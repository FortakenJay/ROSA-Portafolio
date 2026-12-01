import { serializeJsonLd } from "@/lib/seo-text";

// Structured data for search engines and AI assistants. Rendered on the server, so it is in the HTML crawlers fetch.
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
