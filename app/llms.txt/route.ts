import { getIllustrations, getProjects, getSite } from "@/lib/cms";
import { llmsText } from "@/lib/llms";

export async function GET() {
  const [site, projects, illustrations] = await Promise.all([getSite(), getProjects(), getIllustrations()]);
  return new Response(llmsText(site, projects, illustrations), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}
