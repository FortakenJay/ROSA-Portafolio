import type { Metadata } from "next";
import type { CmsImage, SiteContent } from "@/lib/cms";

export const SITE_URL = "https://rosachenliang.com";
export const DEFAULT_NAME = "Rosa Chen Liang";

const STORAGE = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/portfolio/`;

export type Still = { url: string; width?: number; height?: number; alt: string };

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
  const images = still ? [{ url: still.url, width: still.width, height: still.height, alt: still.alt || fullTitle }] : undefined;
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
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: text,
      ...(images ? { images } : {}),
    },
  };
}
