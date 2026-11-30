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

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const [site, fromDatabase] = await Promise.all([getSite(), getProject(slug)]);
  const standIn = !fromDatabase && devStandIns() ? projects.find((item) => item.slug === slug) : undefined;
  if (!fromDatabase && !standIn) notFound();
  const name = nameOf(site);
  const title = fromDatabase?.title ?? standIn?.title ?? "";
  const named = (caption: string) => caption || `${title}, by ${name}`;
  const project: ProjectModel = {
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

  const path = `/projects/${slug}`;
  const description = projectDescription(site, project.title, project.logline);
  const pictures = fromDatabase
    ? [
        ...(fromDatabase.cover ? [{ image: fromDatabase.cover, caption: project.title }] : []),
        ...fromDatabase.images.filter((item) => item.image.id !== fromDatabase.cover?.id),
        ...fromDatabase.sections.flatMap((section) => section.images.map((item) => ({ image: item.image, caption: item.caption || section.title }))),
      ]
    : [];
  const images = pictures
    .map((item) => imageObject(item.image, item.caption))
    .filter((node) => node !== null)
    .slice(0, 30);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Projects", path: "/projects" },
    { name: project.title, path },
  ];
  const structured = graph(
    pageNode({
      type: "WebPage",
      path,
      name: titleFor(project.title, site),
      description,
      image: imageUrl(leadImage(fromDatabase)),
      crumbs,
      extra: { mainEntity: { "@id": `${absoluteUrl(path)}#work` } },
    }),
    {
      "@type": "CreativeWork",
      "@id": `${absoluteUrl(path)}#work`,
      url: absoluteUrl(path),
      name: project.title,
      ...(project.logline ? { abstract: project.logline } : {}),
      description,
      creator: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
      copyrightHolder: { "@id": PERSON_ID },
      isPartOf: { "@id": WEBSITE_ID },
      mainEntityOfPage: { "@id": `${absoluteUrl(path)}#webpage` },
      inLanguage: "en",
      ...(images.length ? { image: images } : {}),
      ...(project.sections.length ? { hasPart: project.sections.map((section) => ({ "@type": "CreativeWork", name: section.title })) } : {}),
    },
    breadcrumbNode(path, crumbs),
  );

  return (
    <>
      <JsonLd data={structured} />
      <Remember queryKey={keyForPath(path) ?? ["rosa", "project", slug]} data={project} />
      <ProjectView project={project} />
    </>
  );
}
