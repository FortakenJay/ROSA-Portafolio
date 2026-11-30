import type { Metadata } from "next";
import type { CmsImage, SiteContent } from "@/lib/cms";
import { clip, listOf } from "@/lib/seo-text";
import { DEFAULT_NAME, ROLE, SITE_URL } from "@/lib/site";
import { storageUrl } from "@/lib/storage";

// One page title, description, canonical address, link preview and structured data recipe for every public page.
// Search engines read the <head>. AI assistants (ChatGPT, Claude, Perplexity, Gemini) read the same tags,
// the JSON-LD below, and /llms.txt.

export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

type Node = Record<string, unknown>;

export function absoluteUrl(path: string) {
  if (path === "" || path === "/") return `${SITE_URL}/`;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function nameOf(site: SiteContent | null) {
  return site?.name?.trim() || DEFAULT_NAME;
}

// "Artist and illustrator" reads as "artist and illustrator" mid-sentence.
export function roleInSentence() {
  return ROLE.charAt(0).toLowerCase() + ROLE.slice(1);
}

// "Artist and illustrator" reads as "Artist and Illustrator" in a page title.
export function roleInTitle() {
  return ROLE.replace(/\b([a-z])([a-z]*)/g, (word, first: string, rest: string) =>
    ["and", "or", "of", "for", "the", "a", "an"].includes(word) ? word : first.toUpperCase() + rest,
  ).replace(/^./, (char) => char.toUpperCase());
}

function withArticle(phrase: string) {
  return `${/^[aeiou]/i.test(phrase) ? "an" : "a"} ${phrase}`;
}

export function titleFor(page: string, site: SiteContent | null) {
  return `${page} | ${nameOf(site)}`;
}

export function homeTitle(site: SiteContent | null) {
  return `${nameOf(site)} | ${roleInTitle()} Portfolio`;
}

// The editor's site description wins. Without one, the page still says who this is and what is here.
export function siteDescription(site: SiteContent | null) {
  const written = site?.description?.trim();
  if (written) return clip(written);
  return `The portfolio of ${nameOf(site)}, ${roleInSentence()}: selected projects, an illustration gallery, an about page, and how to get in touch for work.`;
}

// "Rosa Chen Liang, artist and illustrator": who made the work, as descriptions say it.
export function byline(site: SiteContent | null) {
  return `${nameOf(site)}, ${roleInSentence()}`;
}

// A listing page's description: "Projects by Rosa Chen Liang, artist and illustrator: A, B, and C."
export function listingDescription(kind: string, site: SiteContent | null, items: Array<{ title: string }>) {
  const lead = `${kind} by ${byline(site)}`;
  return items.length ? clip(`${lead}: ${listOf(items.map((item) => item.title))}.`) : `${lead}.`;
}

export function aboutParagraphs(site: SiteContent | null) {
  return site?.aboutDescription ? site.aboutDescription.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean) : [];
}

// A sentence about the person, not the website. The first paragraph of About when there is one.
export function personDescription(site: SiteContent | null) {
  const first = aboutParagraphs(site)[0];
  if (first) return clip(first, 300);
  return `${nameOf(site)} is ${withArticle(roleInSentence())}.`;
}

export function imageUrl(image: CmsImage | null | undefined) {
  if (!image) return null;
  if (image.variants.embed) return image.variants.embed.poster;
  if (image.variants.video) return image.variants.poster ? storageUrl(image.variants.poster) : null;
  return image.variants.lightbox ? storageUrl(image.variants.lightbox) : null;
}

// Every picture gets alt text. The editor's alt text wins, then the caption, then the title of the work.
export function withAlt<T extends CmsImage | null>(image: T, ...fallbacks: Array<string | null | undefined>): T {
  if (!image || image.alt.trim()) return image;
  const alt = fallbacks.map((value) => value?.trim()).find(Boolean);
  return alt ? { ...image, alt } : image;
}

export function socialLinks(site: SiteContent | null) {
  return (site?.socials ?? []).map((social) => social.href).filter((href) => /^https?:\/\//i.test(href));
}

type PageMeta = {
  site: SiteContent | null;
  title: string;
  description: string;
  path: string;
  type?: "website" | "profile" | "article";
  image?: CmsImage | null;
};

// Title, description, canonical, Open Graph and Twitter in one object. Next.js replaces nested objects
// like openGraph per page instead of merging them, so every page sends the whole set.
export function pageMetadata({ site, title, description, path, type = "website", image }: PageMeta): Metadata {
  const url = absoluteUrl(path);
  const picture = imageUrl(image);
  // A page that sets its own openGraph loses the card from app/opengraph-image.tsx, so it is named here.
  const images = picture
    ? [{ url: picture, alt: image?.alt || title }]
    : [{ url: absoluteUrl("/opengraph-image"), width: 1200, height: 630, type: "image/png", alt: nameOf(site) }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      siteName: nameOf(site),
      title,
      description,
      locale: "en_US",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
  };
}

export function graph(...nodes: Array<Node | null | false | undefined>) {
  return { "@context": "https://schema.org", "@graph": nodes.filter(Boolean) };
}

export function personNode(site: SiteContent | null): Node {
  const image = imageUrl(site?.aboutImage);
  const sameAs = socialLinks(site);
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: nameOf(site),
    url: absoluteUrl("/"),
    jobTitle: ROLE,
    description: personDescription(site),
    mainEntityOfPage: absoluteUrl("/about"),
    ...(image ? { image } : {}),
    ...(site?.email ? { email: `mailto:${site.email}` } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteNode(site: SiteContent | null): Node {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: absoluteUrl("/"),
    name: nameOf(site),
    description: siteDescription(site),
    inLanguage: "en",
    author: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
    copyrightHolder: { "@id": PERSON_ID },
  };
}

type Crumb = { name: string; path: string };

export function pageNode({
  type,
  path,
  name,
  description,
  image,
  crumbs,
  extra,
}: {
  type: string;
  path: string;
  name: string;
  description: string;
  image?: string | null;
  crumbs?: Crumb[];
  extra?: Node;
}): Node {
  const url = absoluteUrl(path);
  return {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
    ...(image ? { primaryImageOfPage: { "@type": "ImageObject", url: image } } : {}),
    ...(crumbs?.length ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
    ...extra,
  };
}

export function breadcrumbNode(path: string, crumbs: Crumb[]): Node {
  return {
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(path)}#breadcrumb`,
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

export function imageObject(image: CmsImage, caption: string, credit: string = DEFAULT_NAME): Node | null {
  const url = imageUrl(image);
  if (!url) return null;
  const text = caption.trim() || image.alt.trim();
  return {
    "@type": "ImageObject",
    contentUrl: url,
    url,
    ...(text ? { caption: text } : {}),
    creator: { "@id": PERSON_ID },
    creditText: credit,
    copyrightNotice: `© ${credit}`,
  };
}
