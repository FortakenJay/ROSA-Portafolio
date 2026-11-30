import { getIllustrations, getProjects, getSite } from "@/lib/cms";
import { llmsText } from "@/lib/llms";
import { readOr } from "@/lib/seo";

export async function GET() {
  const [site, projects, illustrations] = await Promise.all([
    readOr(getSite(), null),
    readOr(getProjects(), []),
    readOr(getIllustrations(), []),
  ]);
  return new Response(llmsText(site, projects, illustrations), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}
