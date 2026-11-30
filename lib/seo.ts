import type { Metadata } from "next";
import type { CmsImage, SiteContent } from "@/lib/cms";

export const SITE_URL = "https://rosachenliang.com";
export const DEFAULT_NAME = "Rosa Chen Liang";

const STORAGE = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/portfolio/`;

export type Still = { url: string; width?: number; height?: number; alt: string };

/** The generated site card (app/opengraph-image.tsx), used when a page has no picture of its own. */
export function siteCard(site: SiteContent | null): Still {
  return { url: absolute("/opengraph-image"), width: 1200, height: 630, alt: siteName(site) };
}

/** Reads one CMS list, and gives back the empty value if it fails, so one bad read cannot take a whole file down. */
export async function readOr<T>(read: Promise<T>, empty: T): Promise<T> {
  try {
    return await read;
  } catch (error) {
    console.error(error);
    return empty;
  }
}

export function siteName(site: SiteContent | null) {
  return site?.name?.trim() || DEFAULT_NAME;
}

export function siteDescription(site: SiteContent | null) {
  const written = clip(site?.description ?? "");
  if (written) return written;
  const about = clip(site?.aboutDescription?.split(/\n\s*\n/).find((paragraph) => paragraph.trim()) ?? "");
  if (about) return about;
  return `${siteName(site)}'s art portfolio: animation, storyboards, and illustration.`;
}

export function clip(text: string, max = 160) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, "")}…`;
}

export function absolute(path: string) {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path === "/" ? "" : path}`;
}

/** A still picture that stands for an image, video, or embed, or null when there is none to show. */
export function stillOf(image: CmsImage | null | undefined): Still | null {
  if (!image) return null;
  const alt = image.alt;
  if (image.variants.embed) {
    return image.variants.embed.poster ? { url: image.variants.embed.poster, alt } : null;
  }
  if (image.variants.video) {
    return image.variants.poster ? { url: `${STORAGE}${image.variants.poster}`, width: image.width, height: image.height, alt } : null;
  }
  if (!image.variants.lightbox) return null;
  return { url: `${STORAGE}${image.variants.lightbox}`, width: image.width, height: image.height, alt };
}

export function firstStill(images: Array<CmsImage | null | undefined>) {
  for (const image of images) {
    const still = stillOf(image);
    if (still) return still;
  }
  return null;
}

export function stillsOf(images: Array<CmsImage | null | undefined>) {
  return images.flatMap((image) => {
    const still = stillOf(image);
    return still ? [still] : [];
  });
}

/**
 * Title, description, canonical address, and share cards for one page.
 * A page's openGraph replaces the layout's whole openGraph, so every field is set here.
 */
export function pageMetadata({
  site,
  title,
  description,
  path,
  still,
  type = "website",
}: {
  site: SiteContent | null;
  title?: string;
  description?: string;
  path: string;
  still?: Still | null;
  type?: "website" | "article" | "profile";
}): Metadata {
  const name = siteName(site);
  const fullTitle = title ? `${title}, ${name}` : name;
  const text = clip(description || "") || siteDescription(site);
  const card = still ?? siteCard(site);
  const images = [{ url: card.url, width: card.width, height: card.height, alt: card.alt || fullTitle }];
  return {
    ...(title ? { title } : {}),
    description: text,
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: name,
      locale: "en_US",
      url: path,
      title: fullTitle,
      description: text,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: text,
      images,
    },
  };
}
