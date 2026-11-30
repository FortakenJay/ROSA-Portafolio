import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { ProjectsView, type ProjectCard, type ProjectsModel } from "@/components/projects-view";
import { Remember } from "@/components/remember";
import { devStandIns, getProjects, getSite, type CmsProject, type SiteContent } from "@/lib/cms";
import { firstPlate, projects } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { absoluteUrl, breadcrumbNode, graph, listingDescription, nameOf, pageMetadata, pageNode, PERSON_ID, titleFor, withAlt } from "@/lib/seo";

function projectsDescription(site: SiteContent | null, published: CmsProject[]) {
  return listingDescription("Projects", site, published.map((project) => project.title));
}

export async function generateMetadata(): Promise<Metadata> {
  const [site, published] = await Promise.all([getSite(), getProjects()]);
  return pageMetadata({ site, title: titleFor("Projects", site), description: projectsDescription(site, published), path: "/projects" });
}

export default async function ProjectsPage() {
  const [site, fromDatabase] = await Promise.all([getSite(), getProjects()]);
  const name = nameOf(site);
  const standIn = fromDatabase.length === 0 && devStandIns();
  const list: ProjectCard[] = standIn
    ? projects.map((project) => ({
        slug: project.slug,
        title: project.title,
        logline: project.logline,
        image: null,
        frame: firstPlate(project),
      }))
    : fromDatabase.map((project) => ({
        slug: project.slug,
        title: project.title,
        logline: project.subheading,
        image: withAlt(project.cover ?? project.images[0]?.image ?? null, `${project.title}, a project by ${name}`),
        frame: null,
      }));
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Projects", path: "/projects" },
  ];
  const structured = graph(
    pageNode({
      type: "CollectionPage",
      path: "/projects",
      name: `Projects by ${name}`,
      description: projectsDescription(site, fromDatabase),
      crumbs,
      extra: {
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: list.length,
          itemListElement: list.map((project, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "CreativeWork",
              "@id": `${absoluteUrl(`/projects/${project.slug}`)}#work`,
              url: absoluteUrl(`/projects/${project.slug}`),
              name: project.title,
              ...(project.logline ? { description: project.logline } : {}),
              creator: { "@id": PERSON_ID },
            },
          })),
        },
      },
    }),
    breadcrumbNode("/projects", crumbs),
  );

  return (
    <>
      <JsonLd data={structured} />
      <Remember queryKey={keyForPath("/projects") ?? ["rosa", "projects"]} data={{ projects: list, name } satisfies ProjectsModel} />
      <ProjectsView projects={list} name={name} />
    </>
  );
}
