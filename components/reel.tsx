"use client";

import { ArrowsInIcon, ArrowsOutIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { ArtworkImage } from "@/components/artwork-image";
import { canRequestFullscreen, holdPlate, releasePlate } from "@/components/fill-screen";
import { Plate } from "@/components/plate";
import { useFadingControls, useFullscreenFlag, usePageFill } from "@/components/player-controls";
import type { Shot } from "@/lib/shots";
import { prefersReducedMotion } from "@/lib/motion";

function useReelChrome(playing: boolean) {
  const stage = useRef<HTMLDivElement>(null);
  // Keyboard focus keeps the controls lit; a pointer press that focuses them does not.
  const held = useRef(false);
  const fromPointer = useRef(false);
  // A second tap while the browser is still answering the first request is ignored.
  const requesting = useRef(false);
  const { lit, setLit, clearIdle, fadeLater, showControls } = useFadingControls(playing, held);
  const [full] = useFullscreenFlag(stage);
  const [open, setOpen] = usePageFill(stage);

  function holdControls() {
    if (fromPointer.current) {
      fromPointer.current = false;
      fadeLater();
      return;
    }
    held.current = true;
    setLit(true);
    clearIdle();
  }

  function notePointer() {
    fromPointer.current = true;
  }

  function releaseControls() {
    held.current = false;
    fadeLater();
  }

  async function toggleFull() {
    const node = stage.current;
    if (!node || requesting.current) return;
    if (document.fullscreenElement || open) {
      setOpen(false);
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          releasePlate(node);
        }
      } else {
        releasePlate(node);
      }
      return;
    }
    holdPlate(node);
    // On iPhone there is no Fullscreen API for a <div>: fill the page instead, with the plate held still.
    function fillPage() {
      setOpen(true);
      showControls();
    }
    if (!canRequestFullscreen(node)) {
      fillPage();
      return;
    }
    requesting.current = true;
    try {
      await node.requestFullscreen();
    } catch {
      if (document.fullscreenElement !== node) fillPage();
    } finally {
      requesting.current = false;
    }
  }

  return { stage, full, open, lit, showControls, holdControls, notePointer, releaseControls, toggleFull };
}

export function Reel({ frames, priority = false }: { frames: Shot[]; priority?: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const chrome = useReelChrome(playing);
  const expanded = chrome.full || chrome.open;
  const frame = frames[index];

  useEffect(() => {
    if (!playing) return;
    const reduce = prefersReducedMotion();
    if (reduce) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % frames.length);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [playing, frames.length]);

  function onPlay() {
    const reduce = prefersReducedMotion();
    if (reduce) {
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
            className={`player-control player-play absolute top-1/2 left-1/2 z-10 grid size-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full transition-opacity duration-500 motion-reduce:transition-none ${lit ? "opacity-100" : "pointer-events-none opacity-0"}`}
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
          className={`player-control absolute right-3 bottom-3 z-10 grid size-11 cursor-pointer place-items-center transition-opacity duration-500 motion-reduce:transition-none ${lit ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          {expanded ? <ArrowsInIcon weight="light" size={22} aria-hidden="true" /> : <ArrowsOutIcon weight="light" size={22} aria-hidden="true" />}
        </button>}
      </div>
    </div>
  );
}
