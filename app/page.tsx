import type { Metadata } from "next";
import { HomeView, type HomeModel } from "@/components/home-view";
import { JsonLd } from "@/components/json-ld";
import { Remember } from "@/components/remember";
import { devStandIns, getProjects, getSite } from "@/lib/cms";
import { projects } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { aboutParagraphs, absoluteUrl, graph, homeTitle, imageUrl, nameOf, pageMetadata, pageNode, PERSON_ID, siteDescription, withAlt } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return pageMetadata({ site, title: homeTitle(site), description: siteDescription(site), path: "/" });
}

export default async function Home() {
  const [site, published] = await Promise.all([getSite(), getProjects()]);
  const name = nameOf(site);
  const featured = projects[0];
  const standIns = !site?.homeImage && devStandIns();
  const list =
    published.length > 0
      ? published.map((project) => ({ slug: project.slug, title: project.title, logline: project.subheading ?? "" }))
      : devStandIns()
        ? projects.map((project) => ({ slug: project.slug, title: project.title, logline: project.logline }))
        : [];
  const home: HomeModel = {
    name,
    image: withAlt(site?.homeImage ?? null, `Featured artwork by ${name}`),
    homeText: site?.homeText ?? "",
    standIn: standIns
      ? {
          slug: featured.slug,
          title: featured.title,
          logline: featured.logline,
          frame: { motif: featured.frames[0].motif, palette: featured.frames[0].palette, flip: featured.frames[0].flip },
        }
      : null,
    about: aboutParagraphs(site)[0] ?? "",
    featured: list.slice(0, 3),
  };
  const structured = graph(
    pageNode({
      type: "WebPage",
      path: "/",
      name: homeTitle(site),
      description: siteDescription(site),
      image: imageUrl(site?.homeImage),
      extra: {
        mainEntity: { "@id": PERSON_ID },
        ...(list.length
          ? {
              hasPart: list.map((project) => ({
                "@type": "CreativeWork",
                "@id": `${absoluteUrl(`/projects/${project.slug}`)}#work`,
                name: project.title,
                url: absoluteUrl(`/projects/${project.slug}`),
              })),
            }
          : {}),
      },
    }),
  );
  return (
    <>
      <JsonLd data={structured} />
      <Remember queryKey={keyForPath("/") ?? ["rosa", "home"]} data={home} />
      <HomeView home={home} />
    </>
  );
}
