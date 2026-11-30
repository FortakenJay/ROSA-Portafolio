import type { Metadata } from "next";
import localFont from "next/font/local";
import { Curtain } from "@/components/curtain";
import { QueryProvider } from "@/components/query-provider";
import { RoutePreview } from "@/components/route-preview";
import { ScrollFlow } from "@/components/scroll-flow";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { JsonLd } from "@/components/json-ld";
import { getSite } from "@/lib/cms";
import { SITE_URL, siteCard, siteDescription, siteName, stillOf } from "@/lib/seo";
import { siteGraph } from "@/lib/structured-data";
import "./globals.css";

const display = localFont({
  src: "./fonts/yeseva-one-latin-400.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  variable: "--font-display",
});

const creepyDisplay = localFont({
  src: "./fonts/unifrakturmaguntia-latin-400.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  variable: "--font-creepy-display",
});

const creepyBody = localFont({
  src: [
    { path: "./fonts/spectral-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/spectral-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  display: "swap",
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
  const name = siteName(site);
  const description = siteDescription(site);
  return {
    title: {
      default: name,
      template: `%s, ${name}`,
    },
    metadataBase: new URL(SITE_URL),
    description,
    applicationName: name,
    authors: [{ name, url: SITE_URL }],
    creator: name,
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    openGraph: { type: "website", siteName: name, locale: "en_US", title: name, description, images: [siteCard(site)] },
    twitter: { card: "summary_large_image", title: name, description, images: [siteCard(site)] },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const site = await getSite();
  const name = siteName(site);

  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${creepyDisplay.variable} ${creepyBody.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <JsonLd data={siteGraph(site, stillOf(site?.aboutImage))} />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("rosa-curtain")==="seen")document.documentElement.dataset.curtain="seen";if(localStorage.getItem("rosa-look")==="creepy")document.documentElement.dataset.look="creepy"}catch(e){}`,
          }}
        />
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
