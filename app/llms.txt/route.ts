import { getIllustrations, getProjects, getSite } from "@/lib/cms";
import { readOr } from "@/lib/read-or";
import { aboutParagraphs, absoluteUrl, nameOf, personDescription, roleInSentence, siteDescription, socialLinks } from "@/lib/seo";
import { ROLE } from "@/lib/site";

// /llms.txt: a plain summary of who Rosa is and what is on the site, for AI assistants and the tools behind them.
// It reads the same published rows as the pages, so it changes when the editor saves.
export async function GET() {
  const [site, projects, illustrations] = await Promise.all([
    readOr(getSite(), null),
    readOr(getProjects(), []),
    readOr(getIllustrations(), []),
  ]);
  const name = nameOf(site);
  const lines: string[] = [];
  const line = (text = "") => lines.push(text.replace(/\s+/g, " ").trim());

  line(`# ${name}`);
  line();
  line(`> ${siteDescription(site)}`);
  line();
  line(`${personDescription(site)} This is the official portfolio of ${name} (${roleInSentence()}), at ${absoluteUrl("/")}.`);
  line();

  line("## Pages");
  line();
  line(`- [Home](${absoluteUrl("/")}): ${name}, ${roleInSentence()}. A featured picture and a short note.`);
  line(`- [Projects](${absoluteUrl("/projects")}): every published project, each with its pictures and captions.`);
  line(`- [Illustration](${absoluteUrl("/illustration")}): a gallery of illustration pieces.`);
  line(`- [About](${absoluteUrl("/about")}): who ${name} is, and how to get in touch.`);
  line();

  if (projects.length > 0) {
    line("## Projects");
    line();
    for (const project of projects) {
      const subheading = project.subheading?.trim();
      line(`- [${project.title}](${absoluteUrl(`/projects/${project.slug}`)})${subheading ? `: ${subheading}` : ""}`);
    }
    line();
  }

  const pieces = illustrations.filter((item) => item.pictures.length > 0);
  if (pieces.length > 0) {
    line("## Illustration");
    line();
    for (const item of pieces) {
      const caption = item.caption?.trim();
      line(`- ${item.title}${caption ? `: ${caption}` : ""}`);
    }
    line();
  }

  const about = aboutParagraphs(site);
  if (about.length > 0) {
    line(`## About ${name}`);
    line();
    for (const paragraph of about) {
      line(paragraph);
      line();
    }
  }

  line("## Contact");
  line();
  line(`- Name: ${name}`);
  line(`- Work: ${ROLE}`);
  line(`- Website: ${absoluteUrl("/")}`);
  if (site?.email) line(`- Email: ${site.email}`);
  const links = new Set(socialLinks(site));
  for (const social of site?.socials ?? []) {
    if (links.has(social.href)) line(`- ${social.name}: ${social.href}`);
  }
  line();

  return new Response(`${lines.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
