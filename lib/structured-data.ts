import type { SiteContent } from "@/lib/cms";
import { SITE_URL, absolute, siteDescription, siteName, type Still } from "./seo.ts";

type Thing = Record<string, unknown>;

export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export function siteGraph(site: SiteContent | null, portrait: Still | null): Thing {
  const name = siteName(site);
  const sameAs = (site?.socials ?? []).map((social) => social.href).filter((href) => /^https?:\/\//.test(href));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name,
        url: SITE_URL,
        description: siteDescription(site),
        ...(portrait ? { image: imageObject(portrait, name) } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE_URL,
        name,
        description: siteDescription(site),
        inLanguage: "en",
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
      },
    ],
  };
}

/** Image details Google Images reads for credit: who made it and who holds the copyright. */
export function imageObject(still: Still, name: string, caption?: string): Thing {
  return {
    "@type": "ImageObject",
    contentUrl: still.url,
    ...(still.width && still.height ? { width: still.width, height: still.height } : {}),
    ...(caption || still.alt ? { caption: caption || still.alt } : {}),
    creator: { "@type": "Person", "@id": PERSON_ID, name },
    creditText: name,
    copyrightNotice: `© ${name}`,
  };
}

export function breadcrumbs(items: Array<{ name: string; path: string }>): Thing {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

export function pageGraph(parts: Thing[]): Thing {
  return { "@context": "https://schema.org", "@graph": parts };
}

export function webPage(type: "WebPage" | "CollectionPage" | "ProfilePage", path: string, name: string, description: string, extra: Thing = {}): Thing {
  return {
    "@type": type,
    "@id": `${absolute(path)}#page`,
    url: absolute(path),
    name,
    description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    ...extra,
  };
}

export function jsonLdText(data: Thing) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
