import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ProjectView, type ProjectModel } from "@/components/project-view";
import { Remember } from "@/components/remember";
import { devStandIns, getProject, getProjects, getSite, type CmsProject, type SiteContent } from "@/lib/cms";
import { projects } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { absoluteUrl, breadcrumbNode, graph, imageObject, imageUrl, nameOf, pageMetadata, pageNode, PERSON_ID, roleInSentence, titleFor, WEBSITE_ID, withAlt } from "@/lib/seo";
import { clip } from "@/lib/seo-text";
import type { Shot } from "@/lib/shots";

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const published = await getProjects();
  return published.map((project) => ({ slug: project.slug }));
}

function projectDescription(site: SiteContent | null, title: string, subheading: string) {
  const byline = `A project by ${nameOf(site)}, ${roleInSentence()}.`;
  const lead = subheading.trim();
  if (!lead) return clip(`${title}. ${byline}`);
  return clip(`${/[.!?…]$/.test(lead) ? lead : `${lead}.`} ${byline}`);
}

// The picture a link preview and search result should show: the cover, then the first picture.
function leadImage(project: CmsProject | null) {
  if (!project) return null;
  const candidates = [project.cover, ...project.images.map((item) => item.image), ...project.sections.flatMap((section) => section.images.map((item) => item.image))];
  return candidates.find((image) => image && imageUrl(image)) ?? null;
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [site, project] = await Promise.all([getSite(), getProject(slug)]);
  const standIn = !project && devStandIns() ? projects.find((item) => item.slug === slug) : undefined;
  const title = project?.title ?? standIn?.title ?? "Project";
  const subheading = project?.subheading ?? standIn?.logline ?? "";
  const image = withAlt(leadImage(project), title);
  return pageMetadata({
    site,
    title: titleFor(title, site),
    description: projectDescription(site, title, subheading),
    path: `/projects/${slug}`,
    type: "article",
    image,
  });
}

type StandIn = (typeof projects)[number];

// What the page shows: the published row, or a stand-in drawing in local development. Every picture gets alt text.
function projectModel(fromDatabase: CmsProject | null, standIn: StandIn | undefined, name: string): ProjectModel {
  const title = fromDatabase?.title ?? standIn?.title ?? "";
  const named = (caption: string) => caption || `${title}, by ${name}`;
  return {
    title,
    logline: fromDatabase?.subheading ?? standIn?.logline ?? "",
    cover: fromDatabase?.cover ? { kind: "image", image: withAlt(fromDatabase.cover, `${title}, by ${name}`), caption: "" } : null,
    shots: fromDatabase
      ? fromDatabase.images
          .filter((item) => item.image.id !== fromDatabase.cover?.id)
          .map((item) => ({ kind: "image" as const, image: withAlt(item.image, named(item.caption)), caption: item.caption }))
      : (standIn?.frames ?? []).map((frame): Shot => ({ kind: "plate", spec: frame, caption: frame.caption })),
    sections: (fromDatabase?.sections ?? []).map((section) => ({
      title: section.title,
      shots: section.images.map((item) => ({
        kind: "image" as const,
        image: withAlt(item.image, item.caption, `${section.title}, from ${title} by ${name}`),
        caption: item.caption,
      })),
    })),
  };
}

// Every picture in the project, captioned, for the CreativeWork's image list.
function projectImages(fromDatabase: CmsProject | null, title: string, name: string) {
  if (!fromDatabase) return [];
  const pictures = [
    ...(fromDatabase.cover ? [{ image: fromDatabase.cover, caption: title }] : []),
    ...fromDatabase.images.filter((item) => item.image.id !== fromDatabase.cover?.id),
    ...fromDatabase.sections.flatMap((section) => section.images.map((item) => ({ image: item.image, caption: item.caption || section.title }))),
  ];
  return pictures
    .map((item) => imageObject(item.image, item.caption, name))
    .filter((node) => node !== null)
    .slice(0, 30);
}

// The page, the work on it, and the breadcrumb trail, for search engines and AI assistants.
function projectStructuredData(site: SiteContent | null, path: string, fromDatabase: CmsProject | null, project: ProjectModel) {
  const url = absoluteUrl(path);
  const description = projectDescription(site, project.title, project.logline);
  const images = projectImages(fromDatabase, project.title, nameOf(site));
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Projects", path: "/projects" },
    { name: project.title, path },
  ];
  return graph(
    pageNode({
      type: "WebPage",
      path,
      name: titleFor(project.title, site),
      description,
      image: imageUrl(leadImage(fromDatabase)),
      crumbs,
      extra: { mainEntity: { "@id": `${url}#work` } },
    }),
    {
      "@type": "CreativeWork",
      "@id": `${url}#work`,
      url,
      name: project.title,
      ...(project.logline ? { abstract: project.logline } : {}),
      description,
      creator: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
      copyrightHolder: { "@id": PERSON_ID },
      isPartOf: { "@id": WEBSITE_ID },
      mainEntityOfPage: { "@id": `${url}#webpage` },
      inLanguage: "en",
      ...(images.length ? { image: images } : {}),
      ...(project.sections.length ? { hasPart: project.sections.map((section) => ({ "@type": "CreativeWork", name: section.title })) } : {}),
    },
    breadcrumbNode(path, crumbs),
  );
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const [site, fromDatabase] = await Promise.all([getSite(), getProject(slug)]);
  const standIn = !fromDatabase && devStandIns() ? projects.find((item) => item.slug === slug) : undefined;
  if (!fromDatabase && !standIn) notFound();
  const path = `/projects/${slug}`;
  const project = projectModel(fromDatabase, standIn, nameOf(site));

  return (
    <>
      <JsonLd data={projectStructuredData(site, path, fromDatabase, project)} />
      <Remember queryKey={keyForPath(path) ?? ["rosa", "project", slug]} data={project} />
      <ProjectView project={project} />
    </>
  );
}
