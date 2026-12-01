import type { Metadata } from "next";
import { AboutView, type AboutModel } from "@/components/about-view";
import { JsonLd } from "@/components/json-ld";
import { Remember } from "@/components/remember";
import { devStandIns, getSite, type SiteContent } from "@/lib/cms";
import { aboutPortrait } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { aboutParagraphs, breadcrumbNode, graph, imageUrl, nameOf, pageMetadata, pageNode, personNode, roleInSentence, roleInTitle, withAlt } from "@/lib/seo";
import { clip } from "@/lib/seo-text";

function aboutTitle(site: SiteContent | null) {
  return `About ${nameOf(site)}`;
}

function aboutDescription(site: SiteContent | null) {
  const first = aboutParagraphs(site)[0];
  if (first) return clip(first);
  return `About ${nameOf(site)}, ${roleInSentence()}: background, the work, and how to get in touch.`;
}

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return pageMetadata({
    site,
    title: `${aboutTitle(site)} | ${roleInTitle()}`,
    description: aboutDescription(site),
    path: "/about",
    type: "profile",
  });
}

export default async function AboutPage() {
  const site = await getSite();
  const name = nameOf(site);
  const standIn = devStandIns() && !site;
  const about: AboutModel = {
    name,
    image: withAlt(site?.aboutImage ?? null, `Portrait of ${name}`),
    portrait: standIn ? aboutPortrait : null,
    paragraphs: aboutParagraphs(site),
    email: site?.email || "",
  };
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ];
  const structured = graph(
    pageNode({
      type: "ProfilePage",
      path: "/about",
      name: aboutTitle(site),
      description: aboutDescription(site),
      image: imageUrl(site?.aboutImage),
      crumbs,
      extra: { mainEntity: personNode(site) },
    }),
    breadcrumbNode("/about", crumbs),
  );
  return (
    <>
      <JsonLd data={structured} />
      <Remember queryKey={keyForPath("/about") ?? ["rosa", "about"]} data={about} />
      <AboutView about={about} />
    </>
  );
}
