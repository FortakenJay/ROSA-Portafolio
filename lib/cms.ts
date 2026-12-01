import { cacheLife, cacheTag } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { embedOf, type Embed } from "@/lib/embeds";

export type CmsImage = {
  id: string;
  width: number;
  height: number;
  alt: string;
  thumbhash: string | null;
  dominantColor: string | null;
  variants: {
    widths: number[];
    avif: Record<string, string>;
    webp: Record<string, string>;
    lightbox: string;
    video?: string;
    poster?: string;
    embed?: Embed;
  };
};

export type CmsSection = { title: string; images: CmsPicture[] };

export type CmsPicture = { image: CmsImage; caption: string };

export type SiteContent = {
  name: string;
  description: string;
  homeText: string;
  homeImage: CmsImage | null;
  aboutDescription: string;
  aboutImage: CmsImage | null;
  email: string;
  socials: { name: string; href: string }[];
};

export type CmsProject = {
  slug: string;
  title: string;
  subheading: string;
  images: CmsPicture[];
  sections: CmsSection[];
  cover: CmsImage | null;
};

type CmsIllustration = {
  title: string;
  caption: string;
  pictures: CmsPicture[];
};

export function devStandIns() {
  return process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_SUPABASE_URL;
}

const IMAGE_FIELDS = "id, processing_status, variants, width, height, alt_text, thumbhash, dominant_color";

// The fields every project query reads, with its cover picture.
const PROJECT_FIELDS = `slug, title, subheading, cover:images!projects_cover_image_id_fkey(${IMAGE_FIELDS})`;

// A failed query stops the render with one message for visitors; the details go to the server log.
function failed(message: string): never {
  console.error(message);
  throw new Error("The portfolio could not be loaded.");
}

function reader() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

type Row = Record<string, unknown>;

// A video or an embed: no image sizes, a 16:9 shape when the row has none, and no placeholder.
function mediaImage(row: Row, width: number, height: number, extra: Partial<CmsImage["variants"]>): CmsImage {
  return {
    id: String(row.id),
    width: width || 16,
    height: height || 9,
    alt: String(row.alt_text ?? ""),
    thumbhash: null,
    dominantColor: null,
    variants: { widths: [], avif: {}, webp: {}, lightbox: "", ...extra },
  };
}

function asImage(row: Row | null): CmsImage | null {
  if (!row || row.processing_status !== "ready") return null;
  const variants = row.variants as CmsImage["variants"] | null;
  const width = Number(row.width);
  const height = Number(row.height);
  if (variants?.embed) {
    const embed = embedOf(variants.embed);
    return embed ? mediaImage(row, width, height, { embed }) : null;
  }
  if (variants?.video) {
    return mediaImage(row, width, height, { video: variants.video, poster: typeof variants.poster === "string" ? variants.poster : undefined });
  }
  if (!variants?.widths?.length || !variants.webp || !variants.avif || !variants.lightbox || !width || !height) return null;
  return {
    id: String(row.id),
    width,
    height,
    alt: String(row.alt_text ?? ""),
    thumbhash: (row.thumbhash as string | null) ?? null,
    dominantColor: (row.dominant_color as string | null) ?? null,
    variants,
  };
}

function projectBase(row: Row) {
  return {
    slug: row.slug as string,
    title: row.title as string,
    subheading: (row.subheading as string | null) ?? "",
    cover: asImage(joined(row.cover)),
  };
}

function sectionOf(row: unknown) {
  return (row as { section_id?: string | null }).section_id ?? null;
}

// A joined row arrives as an object or as a one-item array, depending on the relation.
function joined(value: unknown): Row | null {
  if (Array.isArray(value)) return (value[0] as Row | undefined) ?? null;
  return (value as Row | null) ?? null;
}

function picturesOf(rows: unknown): CmsPicture[] {
  const list = Array.isArray(rows) ? rows : [];
  return list
    .map((row) => row as { caption?: string; sort?: number; image?: unknown })
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .flatMap((row) => {
      const image = asImage(joined(row.image));
      if (!image) return [];
      return [{ image, caption: row.caption ?? "" }];
    });
}

async function imagesForPaths(supabase: SupabaseClient, paths: Array<string | null>) {
  const wanted = [...new Set(paths.filter((path): path is string => Boolean(path)))];
  const found = new Map<string, CmsImage>();
  if (wanted.length === 0) return found;
  const { data, error } = await supabase.from("images").select(`${IMAGE_FIELDS}, original_path`).in("original_path", wanted);
  if (error) failed(error.message);
  const rows = (data ?? []) as Row[];
  for (const path of wanted) {
    const matches = rows.filter((row) => row.original_path === path);
    if (matches.length > 1) failed(`More than one picture is stored at ${path}.`);
    const image = asImage(matches[0] ?? null);
    if (image) found.set(path, image);
  }
  return found;
}

// Every published row of a list, in the editor's order. Drafts have no published date.
async function publishedRows(supabase: SupabaseClient, table: string, fields: string) {
  const { data, error } = await supabase.from(table).select(fields).not("published_at", "is", null).order("sort");
  if (error) failed(error.message);
  return (data ?? []) as unknown as Row[];
}

export async function getSite(): Promise<SiteContent | null> {
  "use cache";
  cacheLife("max");
  cacheTag("site");
  const supabase = reader();
  if (!supabase) return null;
  const { data, error } = await supabase.from("site").select("*").eq("id", 1).maybeSingle();
  if (error) failed(error.message);
  if (!data) return null;
  const socials = [
    { name: "Instagram", href: data.instagram_url as string },
    { name: "LinkedIn", href: data.linkedin_url as string },
    { name: "YouTube", href: data.youtube_url as string },
    { name: "Linktree", href: data.linktree_url as string },
  ].filter((item) => item.href);
  const pictures = await imagesForPaths(supabase, [data.home_image_path as string | null, data.about_image_path as string | null]);
  const homeImage = data.home_image_path ? (pictures.get(data.home_image_path as string) ?? null) : null;
  const aboutImage = data.about_image_path ? (pictures.get(data.about_image_path as string) ?? null) : null;
  return {
    name: data.name as string,
    description: (data.description as string) ?? "",
    homeText: data.home_text as string,
    homeImage,
    aboutDescription: data.about_description as string,
    aboutImage,
    email: data.email as string,
    socials,
  };
}

export async function getProjects(): Promise<CmsProject[]> {
  "use cache";
  cacheLife("max");
  cacheTag("projects");
  const supabase = reader();
  if (!supabase) return [];
  const rows = await publishedRows(supabase, "projects", `${PROJECT_FIELDS}, project_images(caption, sort, image:images(${IMAGE_FIELDS}))`);
  return rows.map((row) => ({
    ...projectBase(row),
    images: picturesOf(row.project_images),
    sections: [],
  }));
}

export async function getProject(slug: string): Promise<CmsProject | null> {
  "use cache";
  cacheLife("max");
  cacheTag("projects", `project:${slug}`);
  const supabase = reader();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("projects")
    .select(`${PROJECT_FIELDS}, project_images(caption, sort, section_id, image:images(${IMAGE_FIELDS})), project_sections(id, title, sort)`)
    .eq("slug", slug)
    .not("published_at", "is", null)
    .maybeSingle();
  if (error) failed(error.message);
  if (!data) return null;
  const joins = Array.isArray(data.project_images) ? data.project_images : [];
  const sectionRows = Array.isArray(data.project_sections) ? data.project_sections : [];
  return {
    ...projectBase(data),
    images: picturesOf(joins.filter((row) => !sectionOf(row))),
    sections: sectionRows
      .map((section) => section as { id: string; title: string; sort?: number })
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
      .map((section) => ({
        title: section.title,
        images: picturesOf(joins.filter((row) => sectionOf(row) === section.id)),
      })),
  };
}

export async function getIllustrations(): Promise<CmsIllustration[]> {
  "use cache";
  cacheLife("max");
  cacheTag("illustrations");
  const supabase = reader();
  if (!supabase) return [];
  const rows = await publishedRows(supabase, "illustrations", `title, caption, illustration_images(caption, sort, image:images(${IMAGE_FIELDS}))`);
  return rows.map((row) => ({
    title: row.title as string,
    caption: row.caption as string,
    pictures: picturesOf(row.illustration_images),
  }));
}
