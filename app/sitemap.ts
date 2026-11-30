import type { MetadataRoute } from "next";
import { getIllustrations, getProjects, getSite, type CmsImage } from "@/lib/cms";
import { absolute, readOr, stillsOf } from "@/lib/seo";

function pictures(images: Array<CmsImage | null | undefined>) {
  return [...new Set(stillsOf(images).map((still) => still.url))];
}

function entry(path: string, priority: number, images: string[] = []): MetadataRoute.Sitemap[number] {
  return { url: absolute(path), priority, ...(images.length ? { images } : {}) };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, projects, illustrations] = await Promise.all([
    readOr(getSite(), null),
    readOr(getProjects(), []),
    readOr(getIllustrations(), []),
  ]);
  return [
    entry("/", 1, pictures([site?.homeImage])),
    entry("/projects", 0.9, pictures(projects.map((project) => project.cover ?? project.images[0]?.image))),
    entry(
      "/illustration",
      0.9,
      pictures(illustrations.flatMap((piece) => piece.pictures.map((picture) => picture.image))),
    ),
    entry("/about", 0.7, pictures([site?.aboutImage])),
    ...projects.map((project) =>
      entry(`/projects/${project.slug}`, 0.8, pictures([project.cover, ...project.images.map((item) => item.image)])),
    ),
  ];
}
