import type { Metadata } from "next";
import localFont from "next/font/local";
import { preconnect } from "react-dom";
import { Curtain } from "@/components/curtain";
import { QueryProvider } from "@/components/query-provider";
import { RoutePreview } from "@/components/route-preview";
import { ScrollFlow } from "@/components/scroll-flow";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { JsonLd } from "@/components/json-ld";
import { getSite } from "@/lib/cms";
import { absoluteUrl, graph, homeTitle, nameOf, pageMetadata, personNode, siteDescription, websiteNode } from "@/lib/seo";
import { ROLE, SITE_URL } from "@/lib/site";
import "./globals.css";

const display = localFont({
  src: "./fonts/yeseva-one-latin-400.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  variable: "--font-display",
});

// The creepy look's fonts load when that look is on, so a first visit in the cutesy look does not wait on them.
const creepyDisplay = localFont({
  src: "./fonts/unifrakturmaguntia-latin-400.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
  variable: "--font-creepy-display",
});

const creepyBody = localFont({
  src: [
    { path: "./fonts/spectral-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/spectral-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
  variable: "--font-creepy-body",
});

const body = localFont({
  src: [
    {
      path: "./fonts/petrona-latin.woff2",
      weight: "400 600",
      style: "normal",
    },
    {
      path: "./fonts/petrona-latin-italic.woff2",
      weight: "400 600",
      style: "italic",
    },
  ],
  display: "swap",
  adjustFontFallback: "Times New Roman",
  variable: "--font-body",
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const name = nameOf(site);
  const description = siteDescription(site);
  const google = process.env.GOOGLE_SITE_VERIFICATION;
  const bing = process.env.BING_SITE_VERIFICATION;
  // Defaults for every page. Each page sends its own title, description, canonical address and link preview.
  const { openGraph, twitter } = pageMetadata({ site, title: homeTitle(site), description, path: "/" });
  return {
    description,
    openGraph,
    twitter,
    title: {
      default: homeTitle(site),
      template: `%s | ${name}`,
    },
    metadataBase: new URL(SITE_URL),
    applicationName: name,
    authors: [{ name, url: absoluteUrl("/about") }],
    creator: name,
    publisher: name,
    category: "Art and illustration portfolio",
    keywords: [name, `${name} portfolio`, `${name} ${ROLE.toLowerCase()}`, "illustrator", "artist", "illustration portfolio", "art portfolio"],
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    ...(google || bing
      ? { verification: { ...(google ? { google } : {}), ...(bing ? { other: { "msvalidate.01": bing } } : {}) } }
      : {}),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const site = await getSite();
  const name = nameOf(site);
  // Every picture comes from Supabase Storage. Open that connection while the HTML is still arriving.
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) preconnect(process.env.NEXT_PUBLIC_SUPABASE_URL);

  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${creepyDisplay.variable} ${creepyBody.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("rosa-curtain")==="seen")document.documentElement.dataset.curtain="seen";if(localStorage.getItem("rosa-look")==="creepy")document.documentElement.dataset.look="creepy"}catch(e){}`,
          }}
        />
        <noscript>
          <style>{".curtain,.curtain-petals{display:none!important}html,body{overflow:auto!important}"}</style>
        </noscript>
        <JsonLd data={graph(personNode(site), websiteNode(site))} />
        <QueryProvider>
          <Curtain name={name} />
          <ScrollFlow>
            <SiteHeader name={name} />
            <main className="flex-1">
              <RoutePreview>{children}</RoutePreview>
            </main>
            <SiteFooter site={site} />
          </ScrollFlow>
        </QueryProvider>
      </body>
    </html>
  );
}
