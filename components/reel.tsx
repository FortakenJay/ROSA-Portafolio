"use client";

import { ArrowsInIcon, ArrowsOutIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { ArtworkImage } from "@/components/artwork-image";
import { useFillScreen } from "@/components/fill-screen";
import { Plate } from "@/components/plate";
import { controlLook, playDisc, shownWhen, useFadingControls } from "@/components/player-controls";
import type { Shot } from "@/lib/shots";
import { prefersReducedMotion } from "@/lib/motion";

function useReelChrome(playing: boolean) {
  const stage = useRef<HTMLDivElement>(null);
  // Keyboard focus keeps the controls lit; a pointer press that focuses them does not.
  const held = useRef(false);
  const fromPointer = useRef(false);
  const { lit, showControls, fadeLater, keepLit } = useFadingControls(playing, held);
  const { full, open, toggle } = useFillScreen(stage, showControls);

  function holdControls() {
    if (fromPointer.current) {
      fromPointer.current = false;
      fadeLater();
      return;
    }
    held.current = true;
    keepLit();
  }

  function notePointer() {
    fromPointer.current = true;
  }

  function releaseControls() {
    held.current = false;
    fadeLater();
  }

  return { stage, full, open, lit, showControls, holdControls, notePointer, releaseControls, toggleFull: () => void toggle() };
}

export function Reel({ frames, priority = false }: { frames: Shot[]; priority?: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const chrome = useReelChrome(playing);
  const expanded = chrome.full || chrome.open;
  const frame = frames[index];

  useEffect(() => {
    if (!playing) return;
    if (prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % frames.length);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [playing, frames.length]);

  function onPlay() {
    if (prefersReducedMotion()) {
      setIndex((current) => (current + 1) % frames.length);
      return;
    }
    setPlaying((current) => !current);
  }

  if (!frame) return null;
  const stageView = (
    <ReelStage
      stage={chrome.stage}
      open={chrome.open}
      lit={chrome.lit}
      expanded={expanded}
      frame={frame}
      priority={priority && index === 0}
      playing={playing}
      onPlay={onPlay}
      onPointer={chrome.notePointer}
      onFocus={chrome.holdControls}
      onBlur={chrome.releaseControls}
      onMove={chrome.showControls}
      onFull={chrome.toggleFull}
    />
  );

  return (
    <figure>
      {stageView}
      <figcaption className="mt-3 font-body text-lg leading-relaxed text-plum">{frame.caption}</figcaption>
    </figure>
  );
}

function ReelStage({
  stage,
  open,
  lit,
  expanded,
  frame,
  priority,
  playing,
  onPlay,
  onPointer,
  onFocus,
  onBlur,
  onMove,
  onFull,
}: {
  stage: RefObject<HTMLDivElement | null>;
  open: boolean;
  lit: boolean;
  expanded: boolean;
  frame: Shot;
  priority: boolean;
  playing: boolean;
  onPlay: () => void;
  onPointer: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onMove: () => void;
  onFull: () => void;
}) {
  const embed = frame.kind === "image" && Boolean(frame.image.variants.embed);
  const video = embed || (frame.kind === "image" && Boolean(frame.image.variants.video));
  return (
    <div ref={stage} className={`reel-stage relative border-2 border-ink p-1.5 ${open ? "is-open" : ""}`} style={playing && !lit ? { cursor: "none" } : undefined}>
      <div className="reel-frame relative border-2 border-ink" onPointerMove={onMove} onPointerDown={onMove}>
        {frame.kind === "image" ? (
          <ArtworkImage image={frame.image} sizes="(min-width: 56rem) 56rem, 100vw" priority={priority} controls={video} fullscreen={false} className="w-full" />
        ) : (
          <Plate spec={frame.spec} className="aspect-video w-full" />
        )}
        {video ? null : (
          <button
            type="button"
            onClick={onPlay}
            onPointerDown={onPointer}
            onFocus={onFocus}
            onBlur={onBlur}
            aria-pressed={playing}
            aria-label={playing ? "Pause reel" : "Play reel"}
            className={`${controlLook} ${playDisc} cursor-pointer ${shownWhen(lit)}`}
          >
            {playing ? <PauseIcon weight="light" size={28} aria-hidden="true" /> : <PlayIcon weight="light" size={28} aria-hidden="true" />}
          </button>
        )}
        {embed ? null : <button
          type="button"
          onClick={onFull}
          onPointerDown={onPointer}
          aria-label={expanded ? "Exit full screen" : "Full screen"}
          onFocus={onFocus}
          onBlur={onBlur}
          className={`${controlLook} right-3 bottom-3 size-11 cursor-pointer ${shownWhen(lit)}`}
        >
          {expanded ? <ArrowsInIcon weight="light" size={22} aria-hidden="true" /> : <ArrowsOutIcon weight="light" size={22} aria-hidden="true" />}
        </button>}
      </div>
    </div>
  );
}
