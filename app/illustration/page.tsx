import type { Metadata } from "next";
import { IllustrationView, type IllustrationModel } from "@/components/illustration-view";
import { JsonLd } from "@/components/json-ld";
import { Remember } from "@/components/remember";
import { devStandIns, getIllustrations, getSite, type CmsIllustration, type SiteContent } from "@/lib/cms";
import { gallery } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { breadcrumbNode, graph, imageObject, listingDescription, nameOf, pageMetadata, pageNode, PERSON_ID, titleFor, withAlt } from "@/lib/seo";
import type { Shot } from "@/lib/shots";

const standInPieces = gallery.map((piece) => ({
  title: piece.title,
  pictures: piece.pictures.map((picture) => ({ kind: "plate" as const, spec: picture, caption: picture.caption })),
}));

function illustrationDescription(site: SiteContent | null, published: CmsIllustration[]) {
  return listingDescription("Illustration", site, published.map((item) => item.title));
}

export async function generateMetadata(): Promise<Metadata> {
  const [site, published] = await Promise.all([getSite(), getIllustrations()]);
  return pageMetadata({ site, title: titleFor("Illustration", site), description: illustrationDescription(site, published), path: "/illustration" });
}

export default async function IllustrationPage() {
  const [site, fromDatabase] = await Promise.all([getSite(), getIllustrations()]);
  const name = nameOf(site);
  const pieces: IllustrationModel["pieces"] =
    fromDatabase.length > 0
      ? fromDatabase.flatMap((item) => {
          const pictures: Shot[] = item.pictures.map((picture) => {
            const caption = picture.caption || item.caption || item.title;
            return { kind: "image", image: withAlt(picture.image, caption, `${item.title}, illustration by ${name}`), caption };
          });
          return pictures.length ? [{ title: item.title, pictures }] : [];
        })
      : devStandIns()
        ? standInPieces
        : [];
  const illustration: IllustrationModel = { pieces, name };
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Illustration", path: "/illustration" },
  ];
  const structured = graph(
    pageNode({
      type: "ImageGallery",
      path: "/illustration",
      name: `Illustration by ${name}`,
      description: illustrationDescription(site, fromDatabase),
      crumbs,
      extra: {
        hasPart: fromDatabase
          .filter((item) => item.pictures.length > 0)
          .map((item) => {
            const images = item.pictures
              .map((picture) => imageObject(picture.image, picture.caption || item.caption || item.title, name))
              .filter((node) => node !== null);
            return {
              "@type": "VisualArtwork",
              name: item.title,
              ...(item.caption ? { description: item.caption } : {}),
              artform: "Illustration",
              creator: { "@id": PERSON_ID },
              ...(images.length ? { image: images } : {}),
            };
          }),
      },
    }),
    breadcrumbNode("/illustration", crumbs),
  );

  return (
    <>
      <JsonLd data={structured} />
      <Remember queryKey={keyForPath("/illustration") ?? ["rosa", "illustrations"]} data={illustration} />
      <IllustrationView illustration={illustration} />
    </>
  );
}
