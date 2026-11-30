import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { ProjectsView, type ProjectCard } from "@/components/projects-view";
import { Remember } from "@/components/remember";
import { devStandIns, getProjects, getSite } from "@/lib/cms";
import { projects } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { absolute, firstStill, pageMetadata, siteName, stillOf } from "@/lib/seo";
import { PERSON_ID, breadcrumbs, imageObject, pageGraph, webPage } from "@/lib/structured-data";

function projectCover(image: Parameters<typeof stillOf>[0], name: string) {
  const still = stillOf(image);
  return still ? { image: imageObject(still, name) } : {};
}

function projectsText(name: string) {
  return `Animation and storyboard projects by ${name}.`;
}

export async function generateMetadata(): Promise<Metadata> {
  const [site, published] = await Promise.all([getSite(), getProjects()]);
  return pageMetadata({
    site,
    title: "Projects",
    description: projectsText(siteName(site)),
    path: "/projects",
    still: firstStill(published.flatMap((project) => [project.cover, ...project.images.map((item) => item.image)])),
  });
}

export default async function ProjectsPage() {
  const [fromDatabase, site] = await Promise.all([getProjects(), getSite()]);
  const name = siteName(site);
  const standIn = fromDatabase.length === 0 && devStandIns();
  const list: ProjectCard[] = standIn
    ? projects.map((project) => ({
        slug: project.slug,
        title: project.title,
        logline: project.logline,
        image: null,
        frame: { motif: project.frames[0].motif, palette: project.frames[0].palette, flip: project.frames[0].flip },
      }))
    : fromDatabase.map((project) => ({
        slug: project.slug,
        title: project.title,
        logline: project.subheading,
        image: project.cover ?? project.images[0]?.image ?? null,
        frame: null,
      }));

  return (
    <>
      <JsonLd
        data={pageGraph([
          webPage("CollectionPage", "/projects", `Projects, ${name}`, projectsText(name), {
            hasPart: fromDatabase.map((project) => ({
              "@type": "CreativeWork",
              "@id": `${absolute(`/projects/${project.slug}`)}#work`,
              name: project.title,
              url: absolute(`/projects/${project.slug}`),
              ...(project.subheading ? { description: project.subheading } : {}),
              creator: { "@id": PERSON_ID },
              ...projectCover(project.cover ?? project.images[0]?.image, name),
            })),
          }),
          breadcrumbs([
            { name, path: "/" },
            { name: "Projects", path: "/projects" },
          ]),
        ])}
      />
      <Remember queryKey={keyForPath("/projects") ?? ["rosa", "projects"]} data={list} />
      <ProjectsView projects={list} />
    </>
  );
}
