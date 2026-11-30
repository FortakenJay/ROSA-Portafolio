"use client";

import { PlayIcon, PresentationIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { embedName, embedSrc, isVideoEmbed, type Embed } from "@/lib/embeds";

const play =
  "player-control player-play pointer-events-none absolute top-1/2 left-1/2 z-10 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full";

export function EmbedStill({
  embed,
  width,
  height,
  alt,
  className,
  controls = true,
}: {
  embed: Embed;
  width: number;
  height: number;
  alt: string;
  className?: string;
  controls?: boolean;
}) {
  const [live, setLive] = useState(false);
  const video = isVideoEmbed(embed);
  const title = alt || embedName(embed);
  const frame = `relative block overflow-hidden bg-paper ${className ?? ""}`;
  const ratio = { aspectRatio: `${width} / ${height}` };

  if (controls && (live || !video)) {
    return (
      <div data-media-frame="" className={frame} style={ratio}>
        <iframe
          src={embedSrc(embed)}
          title={title}
          loading={live ? "eager" : "lazy"}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    );
  }

  const still = embed.poster ? (
    <img src={embed.poster} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
  ) : (
    <span className="absolute inset-0 grid place-items-center text-plum">
      <PresentationIcon weight="light" size={48} aria-hidden="true" />
    </span>
  );

  if (!controls) {
    return (
      <div data-media-frame="" className={frame} style={ratio} role="img" aria-label={title}>
        {still}
        {video ? (
          <span aria-hidden="true" className={play}>
            <PlayIcon weight="light" size={28} />
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div data-media-frame="" className={frame} style={ratio}>
      {still}
      <button type="button" onClick={() => setLive(true)} aria-label={`Play ${title}`} className="absolute inset-0 z-10 cursor-pointer" />
      <span aria-hidden="true" className={play}>
        <PlayIcon weight="light" size={28} />
      </span>
    </div>
  );
}
