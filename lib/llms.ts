import type { CmsIllustration, CmsProject, SiteContent } from "@/lib/cms";
import { absolute, clip, siteDescription, siteName } from "./seo.ts";

function line(text: string | null | undefined) {
  return (text ?? "").replace(/\s+/g, " ").trim();
}

/**
 * The llms.txt summary (https://llmstxt.org): a short Markdown page that tells AI assistants
 * who Rosa is, what is on the site, and where to look, so their answers can cite the right page.
 */
export function llmsText(site: SiteContent | null, projects: CmsProject[], illustrations: CmsIllustration[]) {
  const name = siteName(site);
  const about = (site?.aboutDescription ?? "")
    .split(/\n\s*\n/)
    .map(line)
    .filter(Boolean);
  const out: string[] = [`# ${line(name)}`, "", `> ${line(siteDescription(site))}`, ""];
  for (const paragraph of about.slice(0, 3)) out.push(clip(paragraph, 600), "");

  out.push(
    "## Pages",
    "",
    `- [Home](${absolute("/")}): the landing picture and a short note.`,
    `- [Projects](${absolute("/projects")}): animation and storyboard projects, each a sequence of pictures and videos.`,
    `- [Illustration](${absolute("/illustration")}): a gallery of illustrations.`,
    `- [About](${absolute("/about")}): who ${line(name)} is, and how to get in touch.`,
    "",
  );

  if (projects.length) {
    out.push("## Projects", "");
    for (const project of projects) {
      const note = line(project.subheading);
      out.push(`- [${line(project.title)}](${absolute(`/projects/${project.slug}`)})${note ? `: ${note}` : ""}`);
    }
    out.push("");
  }

  const pieces = illustrations.filter((piece) => piece.pictures.length > 0);
  if (pieces.length) {
    out.push("## Illustration", "");
    for (const piece of pieces) {
      const note = line(piece.caption);
      out.push(`- ${line(piece.title)}${note ? `: ${note}` : ""}`);
    }
    out.push("");
  }

  const links = [
    ...(site?.email ? [`- Email: ${line(site.email)}`] : []),
    ...(site?.socials ?? []).filter((social) => /^https?:\/\//.test(social.href)).map((social) => `- ${social.name}: ${social.href}`),
  ];
  if (links.length) out.push("## Contact", "", ...links, "");

  out.push(
    "## Use",
    "",
    `All artwork on this site is by ${line(name)} and is shared for viewing. Please credit ${line(name)} and link to the page when citing it. It is not licensed for training AI models.`,
    "",
  );
  return out.join("\n");
}
