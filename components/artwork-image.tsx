import { thumbHashToDataURL } from "thumbhash";
import { EmbedStill } from "@/components/embed-still";
import { VideoStill } from "@/components/video-still";
import type { CmsImage } from "@/lib/cms";

const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio/`;

export function ArtworkImage({
  image,
  sizes,
  priority = false,
  className,
  controls = true,
  fullscreen = true,
}: {
  image: CmsImage;
  sizes: string;
  priority?: boolean;
  className?: string;
  controls?: boolean;
  fullscreen?: boolean;
}) {
  if (image.variants.embed) {
    return (
      <EmbedStill
        embed={image.variants.embed}
        width={image.width}
        height={image.height}
        alt={image.alt}
        className={className}
        controls={controls}
      />
    );
  }
  if (image.variants.video) {
    return (
      <VideoStill
        src={`${base}${image.variants.video}`}
        poster={image.variants.poster ? `${base}${image.variants.poster}` : null}
        width={image.width}
        height={image.height}
        alt={image.alt}
        className={className}
        controls={controls}
        fullscreen={fullscreen}
      />
    );
  }
  const set = (format: "avif" | "webp") => image.variants.widths.map((width) => `${base}${image.variants[format][String(width)]} ${width}w`).join(", ");
  const fallback = image.variants.webp[String(image.variants.widths.at(-1))];
  const thumb = thumbUrl(image.thumbhash);
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        src={`${base}${fallback}`}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={className}
        style={{
          aspectRatio: `${image.width} / ${image.height}`,
          backgroundColor: image.dominantColor ?? undefined,
          backgroundImage: thumb ? `url(${thumb})` : undefined,
          backgroundSize: "cover",
        }}
      />
    </picture>
  );
}

// Decoding a thumbhash draws a small PNG. Keep each one, so a reel that changes frames does not redraw them.
const thumbs = new Map<string, string | null>();

function thumbUrl(value: string | null) {
  if (!value) return null;
  const known = thumbs.get(value);
  if (known !== undefined) return known;
  let url: string | null = null;
  try {
    const binary = atob(value);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    url = thumbHashToDataURL(bytes);
  } catch {
    url = null;
  }
  if (thumbs.size > 500) thumbs.clear();
  thumbs.set(value, url);
  return url;
}
