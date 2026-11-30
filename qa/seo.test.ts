import assert from "node:assert/strict";
import test from "node:test";
import type { CmsImage, CmsProject, SiteContent } from "../lib/cms.ts";
import robots from "../app/robots.ts";
import { ANSWER_CRAWLERS, TRAINING_CRAWLERS } from "../lib/crawlers.ts";
import { llmsText } from "../lib/llms.ts";
import { clip, pageMetadata, siteDescription, stillOf } from "../lib/seo.ts";
import { jsonLdText, siteGraph } from "../lib/structured-data.ts";

const site: SiteContent = {
  name: "Rosa Chen Liang",
  description: "",
  homeText: "",
  homeImage: null,
  aboutDescription: "Rosa draws storyboards and animates small creatures.\n\nShe lives by the sea.",
  aboutImage: null,
  email: "rosa@example.com",
  socials: [
    { name: "Instagram", href: "https://instagram.com/rosa" },
    { name: "Broken", href: "javascript:alert(1)" },
  ],
};

function picture(variants: Partial<CmsImage["variants"]>): CmsImage {
  return {
    id: "1",
    width: 1600,
    height: 900,
    alt: "A rabbit's eye",
    thumbhash: null,
    dominantColor: null,
    variants: { widths: [], avif: {}, webp: {}, lightbox: "", ...variants },
  };
}

test("an empty site description still gives every page a description", () => {
  assert.equal(siteDescription(site), "Rosa draws storyboards and animates small creatures.");
  assert.match(siteDescription({ ...site, aboutDescription: "" }), /^Rosa Chen Liang's art portfolio/);
  assert.equal(siteDescription({ ...site, description: "  Storyboards\n and   animation. " }), "Storyboards and animation.");
});

test("long text is cut on a word, under the search snippet length", () => {
  const cut = clip("word ".repeat(80), 160);
  assert.ok(cut.length <= 160);
  assert.ok(cut.endsWith("word…"));
});

test("a video's share picture is its poster, never an empty file address", () => {
  assert.equal(stillOf(picture({ video: "v/1/video.mp4" })), null);
  assert.match(stillOf(picture({ video: "v/1/video.mp4", poster: "v/1/poster.webp" }))?.url ?? "", /portfolio\/v\/1\/poster\.webp$/);
  assert.match(stillOf(picture({ lightbox: "v/1/lightbox.webp" }))?.url ?? "", /portfolio\/v\/1\/lightbox\.webp$/);
  assert.equal(
    stillOf(picture({ embed: { provider: "youtube", id: "dQw4w9WgXcQ", poster: "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg" } }))?.url,
    "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg",
  );
});

test("a page's share card carries its own title, description, and canonical address", () => {
  const meta = pageMetadata({ site, title: "About", description: "Who Rosa is.", path: "/about" });
  assert.deepEqual(meta.alternates, { canonical: "/about" });
  assert.equal(meta.description, "Who Rosa is.");
  const og = meta.openGraph as Record<string, unknown>;
  assert.equal(og.title, "About, Rosa Chen Liang");
  assert.equal(og.url, "/about");
  const card = [{ url: "https://rosachenliang.com/opengraph-image", width: 1200, height: 630, alt: "Rosa Chen Liang" }];
  assert.deepEqual(og.images, card, "no picture of its own means the generated site card is used");
  assert.deepEqual((meta.twitter as Record<string, unknown>).images, card);

  const withStill = pageMetadata({ site, title: "Hare", path: "/projects/hare", still: { url: "https://i.ytimg.com/vi/x/maxresdefault.jpg", alt: "Hare" } });
  assert.deepEqual((withStill.openGraph as { images: Array<{ url: string }> }).images.map((image) => image.url), ["https://i.ytimg.com/vi/x/maxresdefault.jpg"]);
});

test("structured data names Rosa, links only real profiles, and cannot close its script tag", () => {
  const graph = siteGraph(site, null) as { "@graph": Array<Record<string, unknown>> };
  const person = graph["@graph"].find((node) => node["@type"] === "Person");
  assert.equal(person?.name, "Rosa Chen Liang");
  assert.deepEqual(person?.sameAs, ["https://instagram.com/rosa"]);
  const hostile = { name: "</script><script>alert(1)</script>", nested: { note: "a < b" } };
  const text = jsonLdText(hostile);
  assert.equal(text.includes("<"), false, "no raw < can close the script tag");
  assert.deepEqual(JSON.parse(text), hostile, "the data itself survives the escaping");
});

test("llms.txt lists the pages, each published project, and how to get in touch", () => {
  const projects = [{ slug: "the-rabbit-the-hare", title: "The Rabbit & The Hare", subheading: "A short about patience.", images: [], sections: [], cover: null }] as CmsProject[];
  const text = llmsText(site, projects, []);
  assert.match(text, /^# Rosa Chen Liang\n\n> /);
  assert.match(text, /- \[The Rabbit & The Hare\]\(https:\/\/rosachenliang\.com\/projects\/the-rabbit-the-hare\): A short about patience\./);
  assert.match(text, /- Email: rosa@example\.com/);
  assert.equal(text.includes("javascript:"), false);
  const blank = [{ slug: "blank", title: "Blank", subheading: null, images: [], sections: [], cover: null }] as unknown as CmsProject[];
  const pieces = [{ title: "Tea Time", caption: null, pictures: [{ image: picture({ lightbox: "v/2/lightbox.webp" }), caption: "" }] }] as unknown as Parameters<typeof llmsText>[2];
  const sparse = llmsText(site, blank, pieces);
  assert.match(sparse, /- \[Blank\]\(https:\/\/rosachenliang\.com\/projects\/blank\)\n/);
  assert.match(sparse, /- Tea Time\n/);
  assert.match(text, /small creatures\.\n\nShe lives by the sea\./);
});

test("robots.txt blocks training crawlers, allows answer crawlers, and names the sitemap", () => {
  const output = robots();
  const rules = Array.isArray(output.rules) ? output.rules : [output.rules];
  const ruleFor = (agent: string) =>
    rules.find((rule) => (Array.isArray(rule.userAgent) ? rule.userAgent : [rule.userAgent]).includes(agent));
  for (const agent of TRAINING_CRAWLERS) {
    assert.equal(ruleFor(agent)?.disallow, "/", `${agent} is kept out`);
    assert.equal(ruleFor(agent)?.allow, undefined, `${agent} is not let back in`);
  }
  for (const agent of ANSWER_CRAWLERS) {
    assert.equal(ruleFor(agent)?.allow, "/", `${agent} may read the site`);
    assert.notEqual(ruleFor(agent)?.disallow, "/", `${agent} is not shut out`);
  }
  assert.equal(ruleFor("*")?.allow, "/");
  assert.equal(output.sitemap, "https://rosachenliang.com/sitemap.xml");
  const blocked = new Set(TRAINING_CRAWLERS.map((name) => name.toLowerCase()));
  for (const name of ANSWER_CRAWLERS) assert.equal(blocked.has(name.toLowerCase()), false, `${name} is in both lists`);
});
