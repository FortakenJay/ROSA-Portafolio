import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ProjectView, type ProjectModel } from "@/components/project-view";
import { Remember } from "@/components/remember";
import { devStandIns, getProject, getProjects, getSite, type CmsProject } from "@/lib/cms";
import { projects } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { absolute, firstStill, pageMetadata, siteName, stillsOf } from "@/lib/seo";
import type { Shot } from "@/lib/shots";
import { PERSON_ID, WEBSITE_ID, breadcrumbs, imageObject, pageGraph } from "@/lib/structured-data";

function allImages(project: CmsProject) {
  return [project.cover, ...project.images.map((item) => item.image), ...project.sections.flatMap((section) => section.images.map((item) => item.image))];
}

function projectText(title: string, subheading: string, name: string) {
  return subheading || `${title}, a project by ${name}.`;
}

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const published = await getProjects();
  return published.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [project, site] = await Promise.all([getProject(slug), getSite()]);
  const standIn = !project && devStandIns() ? projects.find((item) => item.slug === slug) : undefined;
  const title = project?.title ?? standIn?.title ?? "Project";
  return pageMetadata({
    site,
    title,
    description: projectText(title, project?.subheading ?? standIn?.logline ?? "", siteName(site)),
    path: `/projects/${slug}`,
    still: project ? firstStill(allImages(project)) : null,
    type: "article",
  });
}

type StandIn = (typeof projects)[number];

function imageShots(items: CmsProject["images"]): Shot[] {
  return items.map((item) => ({ kind: "image", image: item.image, caption: item.caption }));
}

function projectModel(fromDatabase: CmsProject | null, standIn: StandIn | undefined): ProjectModel {
  if (!fromDatabase) {
    return {
      title: standIn?.title ?? "",
      logline: standIn?.logline ?? "",
      cover: null,
      shots: (standIn?.frames ?? []).map((frame): Shot => ({ kind: "plate", spec: frame, caption: frame.caption })),
      sections: [],
    };
  }
  const coverId = fromDatabase.cover?.id;
  return {
    title: fromDatabase.title,
    logline: fromDatabase.subheading,
    cover: fromDatabase.cover ? { kind: "image", image: fromDatabase.cover, caption: "" } : null,
    shots: imageShots(fromDatabase.images.filter((item) => item.image.id !== coverId)),
    sections: fromDatabase.sections.map((section) => ({ title: section.title, shots: imageShots(section.images) })),
  };
}

function projectGraph(slug: string, project: ProjectModel, fromDatabase: CmsProject | null, name: string) {
  const path = `/projects/${slug}`;
  const url = absolute(path);
  const stills = fromDatabase ? stillsOf(allImages(fromDatabase)) : [];
  return pageGraph([
    {
      "@type": "CreativeWork",
      "@id": `${url}#work`,
      name: project.title,
      description: projectText(project.title, project.logline, name),
      url,
      inLanguage: "en",
      creator: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
      isPartOf: { "@id": WEBSITE_ID },
      mainEntityOfPage: url,
      ...(stills.length ? { image: stills.map((still) => imageObject(still, name)) } : {}),
    },
    breadcrumbs([
      { name, path: "/" },
      { name: "Projects", path: "/projects" },
      { name: project.title, path },
    ]),
  ]);
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const [fromDatabase, site] = await Promise.all([getProject(slug), getSite()]);
  const standIn = !fromDatabase && devStandIns() ? projects.find((item) => item.slug === slug) : undefined;
  if (!fromDatabase && !standIn) notFound();
  const project = projectModel(fromDatabase, standIn);
  return (
    <>
      <JsonLd data={projectGraph(slug, project, fromDatabase, siteName(site))} />
      <Remember queryKey={keyForPath(`/projects/${slug}`) ?? ["rosa", "project", slug]} data={project} />
      <ProjectView project={project} />
    </>
  );
}
