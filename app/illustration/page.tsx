import type { Metadata } from "next";
import { IllustrationView, type IllustrationModel } from "@/components/illustration-view";
import { JsonLd } from "@/components/json-ld";
import { Remember } from "@/components/remember";
import { devStandIns, getIllustrations, getSite } from "@/lib/cms";
import { gallery } from "@/lib/content";
import { keyForPath } from "@/lib/page-cache";
import { firstStill, pageMetadata, siteName, stillOf } from "@/lib/seo";
import type { Shot } from "@/lib/shots";
import { PERSON_ID, breadcrumbs, imageObject, pageGraph, webPage } from "@/lib/structured-data";

function illustrationText(name: string) {
  return `Illustrations by ${name}.`;
}

const standInPieces = gallery.map((piece) => ({
  title: piece.title,
  pictures: piece.pictures.map((picture) => ({ kind: "plate" as const, spec: picture, caption: picture.caption })),
}));

export async function generateMetadata(): Promise<Metadata> {
  const [site, pieces] = await Promise.all([getSite(), getIllustrations()]);
  return pageMetadata({
    site,
    title: "Illustration",
    description: illustrationText(siteName(site)),
    path: "/illustration",
    still: firstStill(pieces.flatMap((piece) => piece.pictures.map((picture) => picture.image))),
  });
}

export default async function IllustrationPage() {
  const [fromDatabase, site] = await Promise.all([getIllustrations(), getSite()]);
  const name = siteName(site);
  const pieces: IllustrationModel["pieces"] =
    fromDatabase.length > 0
      ? fromDatabase.flatMap((item) => {
          const pictures: Shot[] = item.pictures.map((picture) => ({
            kind: "image",
            image: picture.image,
            caption: picture.caption || item.caption || item.title,
          }));
          return pictures.length ? [{ title: item.title, pictures }] : [];
        })
      : devStandIns()
        ? standInPieces
        : [];
  const illustration = { pieces };

  const artworks = fromDatabase.flatMap((piece) => {
    const images = piece.pictures.flatMap((picture) => {
      const still = stillOf(picture.image);
      return still ? [imageObject(still, name, picture.caption || piece.caption || piece.title)] : [];
    });
    if (images.length === 0) return [];
    return [
      {
        "@type": "VisualArtwork",
        name: piece.title,
        ...(piece.caption ? { description: piece.caption } : {}),
        artform: "Illustration",
        creator: { "@id": PERSON_ID },
        image: images,
      },
    ];
  });
  return (
    <>
      <JsonLd
        data={pageGraph([
          webPage("CollectionPage", "/illustration", `Illustration, ${name}`, illustrationText(name), artworks.length ? { hasPart: artworks } : {}),
          breadcrumbs([
            { name, path: "/" },
            { name: "Illustration", path: "/illustration" },
          ]),
        ])}
      />
      <Remember queryKey={keyForPath("/illustration") ?? ["rosa", "illustrations"]} data={illustration} />
      <IllustrationView illustration={illustration} />
    </>
  );
}
