import type { MetadataRoute } from "next";
import { getIllustrations, getProjects, getSite, type CmsImage } from "@/lib/cms";
import { readOr } from "@/lib/read-or";
import { absoluteUrl, imageUrl } from "@/lib/seo";

// Every public page, with the pictures on it, so Google Images and Bing can index the work as well as the pages.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, projects, illustrations] = await Promise.all([
    readOr(getSite(), null),
    readOr(getProjects(), []),
    readOr(getIllustrations(), []),
  ]);
  const urls = (images: Array<CmsImage | null | undefined>) => [...new Set(images.map(imageUrl).filter((url): url is string => Boolean(url)))];
  const entry = (path: string, priority: number, images: Array<CmsImage | null | undefined> = []): MetadataRoute.Sitemap[number] => {
    const list = urls(images);
    return { url: absoluteUrl(path), changeFrequency: "monthly", priority, ...(list.length ? { images: list } : {}) };
  };
  return [
    entry("/", 1, [site?.homeImage]),
    entry("/about", 0.9, [site?.aboutImage]),
    entry(
      "/projects",
      0.8,
      projects.map((project) => project.cover ?? project.images[0]?.image),
    ),
    entry(
      "/illustration",
      0.8,
      illustrations.flatMap((item) => item.pictures.map((picture) => picture.image)),
    ),
    ...projects.map((project) => entry(`/projects/${project.slug}`, 0.7, [project.cover, ...project.images.map((item) => item.image)])),
  ];
}
