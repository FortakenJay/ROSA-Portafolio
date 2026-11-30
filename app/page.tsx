import type { Metadata } from "next";
import { HomeView, type HomeModel } from "@/components/home-view";
import { JsonLd } from "@/components/json-ld";
import { Remember } from "@/components/remember";
import { devStandIns, getSite } from "@/lib/cms";
import { projects } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { graph, homeTitle, imageUrl, nameOf, pageMetadata, pageNode, PERSON_ID, siteDescription, withAlt } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return pageMetadata({ site, title: homeTitle(site), description: siteDescription(site), path: "/" });
}

export default async function Home() {
  const site = await getSite();
  const name = nameOf(site);
  const featured = projects[0];
  const home: HomeModel = {
    image: withAlt(site?.homeImage ?? null, `Featured artwork by ${name}`),
    homeText: site?.homeText ?? "",
    standIn:
      !site?.homeImage && devStandIns()
        ? {
            slug: featured.slug,
            title: featured.title,
            logline: featured.logline,
            frame: { motif: featured.frames[0].motif, palette: featured.frames[0].palette, flip: featured.frames[0].flip },
          }
        : null,
  };
  // Only what this page shows: whose site it is, and its picture. Each project describes itself on its own page.
  const structured = graph(
    pageNode({
      type: "WebPage",
      path: "/",
      name: homeTitle(site),
      description: siteDescription(site),
      image: imageUrl(site?.homeImage),
      extra: { mainEntity: { "@id": PERSON_ID } },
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
