import type { Metadata } from "next";
import { AboutView, type AboutModel } from "@/components/about-view";
import { JsonLd } from "@/components/json-ld";
import { Remember } from "@/components/remember";
import { devStandIns, getSite } from "@/lib/cms";
import { aboutPortrait } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { pageMetadata, siteName, stillOf } from "@/lib/seo";
import { PERSON_ID, breadcrumbs, pageGraph, webPage } from "@/lib/structured-data";

function aboutText(site: Awaited<ReturnType<typeof getSite>>) {
  return site?.aboutDescription?.split(/\n\s*\n/).find((paragraph) => paragraph.trim()) ?? "";
}

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return pageMetadata({
    site,
    title: "About",
    description: aboutText(site) || `About ${siteName(site)}, and how to get in touch.`,
    path: "/about",
    still: stillOf(site?.aboutImage),
    type: "profile",
  });
}

export default async function AboutPage() {
  const site = await getSite();
  const standIn = devStandIns() && !site;
  const about: AboutModel = {
    image: site?.aboutImage ?? null,
    portrait: standIn ? aboutPortrait : null,
    paragraphs: site?.aboutDescription ? site.aboutDescription.split(/\n\s*\n/).filter(Boolean) : [],
    email: site?.email || "",
  };
  const name = siteName(site);
  const description = aboutText(site) || `About ${name}, and how to get in touch.`;
  return (
    <>
      <JsonLd
        data={pageGraph([
          webPage("ProfilePage", "/about", `About, ${name}`, description, { mainEntity: { "@id": PERSON_ID } }),
          breadcrumbs([
            { name, path: "/" },
            { name: "About", path: "/about" },
          ]),
        ])}
      />
      <Remember queryKey={keyForPath("/about") ?? ["rosa", "about"]} data={about} />
      <AboutView about={about} />
    </>
  );
}
