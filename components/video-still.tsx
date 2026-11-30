"use client";

import { ArrowsInIcon, ArrowsOutIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { canRequestFullscreen, holdPlate, lockPage, releasePlate } from "@/components/fill-screen";

const chrome =
  "player-control absolute z-10 grid place-items-center transition-opacity duration-500 motion-reduce:transition-none";

function usePlayerChrome(playing: boolean) {
  const frame = useRef<HTMLDivElement>(null);
  const idle = useRef<number | null>(null);
  const playingRef = useRef(playing);
  // A second tap while the browser is still answering the first request is ignored.
  const requesting = useRef(false);
  const [lit, setLit] = useState(true);
  const [full, setFull] = useState(false);
  const [open, setOpen] = useState(false);

  function clearIdle() {
    if (idle.current === null) return;
    window.clearTimeout(idle.current);
    idle.current = null;
  }

  function fadeLater() {
    clearIdle();
    if (!playingRef.current) return;
    idle.current = window.setTimeout(() => {
      idle.current = null;
      if (!playingRef.current) {
        setLit(true);
        return;
      }
      setLit(false);
    }, 1600);
  }

  function showControls() {
    setLit(true);
    fadeLater();
  }

  function holdOpen() {
    playingRef.current = false;
    setLit(true);
    clearIdle();
  }

  useEffect(() => {
    playingRef.current = playing;
    if (idle.current !== null) {
      window.clearTimeout(idle.current);
      idle.current = null;
    }
    if (!playing) return;
    idle.current = window.setTimeout(() => {
      idle.current = null;
      if (!playingRef.current) return;
      setLit(false);
    }, 1600);
    return () => {
      if (idle.current === null) return;
      window.clearTimeout(idle.current);
      idle.current = null;
    };
  }, [playing]);

  useEffect(() => {
    function onChange() {
      const node = frame.current;
      const active = document.fullscreenElement === node;
      setFull(active);
      if (active || !node) return;
      releasePlate(node);
    }
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const unlock = lockPage();
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      if (frame.current) releasePlate(frame.current);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // `native` opens the phone's own video player (iPhone) and says whether it did.
  async function toggleFull(native?: () => boolean) {
    const node = frame.current;
    if (!node) return;
    if (document.fullscreenElement === node) {
      try {
        await document.exitFullscreen();
      } catch {
        setFull(false);
      }
      return;
    }
    if (open) {
      setOpen(false);
      releasePlate(node);
      return;
    }
    if (requesting.current) return;
    holdPlate(node);
    if (canRequestFullscreen(node)) {
      requesting.current = true;
      try {
        await node.requestFullscreen();
        return;
      } catch {
        // Fall through to the phone's player or the page-filling overlay, unless full screen happened anyway.
        if (document.fullscreenElement === node) return;
      } finally {
        requesting.current = false;
      }
    }
    if (native?.()) {
      releasePlate(node);
      return;
    }
    setOpen(true);
    showControls();
  }

  return { frame, lit, full: full || open, open, showControls, holdOpen, toggleFull };
}

function markFirstFrame(node: HTMLVideoElement) {
  if (node.dataset.framed === "1" || !Number.isFinite(node.duration) || node.duration <= 0) return;
  const mark = Math.min(0.1, node.duration / 2);
  node.dataset.framed = "1";
  if (node.currentTime < mark) node.currentTime = mark;
}

function playOrPause(node: HTMLVideoElement | null, src: string, onStart: () => void, onPlaying: (playing: boolean) => void) {
  if (!node) return;
  if (!node.getAttribute("src")) {
    node.src = src;
    onStart();
  }
  if (!node.paused) {
    node.pause();
    onPlaying(false);
    return;
  }
  const play = node.play();
  if (play) void play.then(() => onPlaying(true)).catch(() => onPlaying(false));
}

function StillMedia({
  video,
  src,
  poster,
  alt,
  started,
  onPlaying,
  onPause,
}: {
  video: RefObject<HTMLVideoElement | null>;
  src: string;
  poster: string | null;
  alt: string;
  started: boolean;
  onPlaying: (playing: boolean) => void;
  onPause: () => void;
}) {
  const showingFile = started || !poster;
  return (
    <>
      <video
        ref={video}
        src={showingFile ? src : undefined}
        poster={poster ?? undefined}
        playsInline
        preload={showingFile ? "metadata" : "none"}
        aria-label={alt}
        className={showingFile ? "h-full w-full bg-paper object-contain" : "absolute h-px w-px overflow-hidden"}
        onLoadedMetadata={(event) => {
          if (!started) markFirstFrame(event.currentTarget);
        }}
        onPlay={() => onPlaying(true)}
        onPause={() => {
          onPause();
          onPlaying(false);
        }}
        onEnded={() => onPlaying(false)}
      />
      {started || !poster ? null : <img src={poster} alt="" className="h-full w-full object-contain" />}
    </>
  );
}

function PlayerButtons({
  controls,
  fullscreen,
  lit,
  full,
  playing,
  hidden,
  showControls,
  toggle,
  toggleFull,
}: {
  controls: boolean;
  fullscreen: boolean;
  lit: boolean;
  full: boolean;
  playing: boolean;
  hidden: string;
  showControls: () => void;
  toggle: () => void;
  toggleFull: () => Promise<void>;
}) {
  if (!controls) return null;
  return (
    <>
      <button
        type="button"
        onClick={toggle}
        onFocus={showControls}
        aria-pressed={playing}
        aria-label={playing ? "Pause" : "Play"}
        className="absolute inset-0 z-10"
        style={{ cursor: !playing || lit ? "pointer" : "none" }}
      />
      <span aria-hidden="true" className={`${chrome} pointer-events-none player-play top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full ${hidden}`}>
        {playing ? <PauseIcon weight="light" size={28} /> : <PlayIcon weight="light" size={28} />}
      </span>
      {fullscreen ? (
        <button
          type="button"
          onClick={() => {
            showControls();
            void toggleFull();
          }}
          onFocus={showControls}
          aria-label={full ? "Exit full screen" : "Full screen"}
          className={`${chrome} right-3 bottom-3 z-20 size-11 ${hidden}`}
        >
          {full ? <ArrowsInIcon weight="light" size={22} aria-hidden="true" /> : <ArrowsOutIcon weight="light" size={22} aria-hidden="true" />}
        </button>
      ) : null}
    </>
  );
}

function PlayerStage({
  frame,
  video,
  src,
  poster,
  alt,
  className,
  width,
  height,
  controls,
  fullscreen,
  lit,
  full,
  open,
  started,
  playing,
  hidden,
  showControls,
  toggle,
  toggleFull,
  onPlaying,
  onPause,
}: {
  frame: RefObject<HTMLDivElement | null>;
  video: RefObject<HTMLVideoElement | null>;
  src: string;
  poster: string | null;
  alt: string;
  className?: string;
  width: number;
  height: number;
  controls: boolean;
  fullscreen: boolean;
  lit: boolean;
  full: boolean;
  open: boolean;
  started: boolean;
  playing: boolean;
  hidden: string;
  showControls: () => void;
  toggle: () => void;
  toggleFull: () => Promise<void>;
  onPlaying: (playing: boolean) => void;
  onPause: () => void;
}) {
  return (
    <div
      ref={frame}
      data-media-frame=""
      className={`relative block ${full ? "grid h-full w-full place-items-center bg-ink" : ""} ${open ? "player-open" : ""} ${className ?? ""}`}
      style={{
        ...(full ? {} : { aspectRatio: `${width} / ${height}` }),
        cursor: controls && playing && !lit ? "none" : undefined,
      }}
      onPointerMove={controls ? showControls : undefined}
      onPointerDown={controls ? showControls : undefined}
    >
      <StillMedia video={video} src={src} poster={poster} alt={alt} started={started} onPlaying={onPlaying} onPause={onPause} />
      <PlayerButtons
        controls={controls}
        fullscreen={fullscreen}
        lit={lit}
        full={full}
        playing={playing}
        hidden={hidden}
        showControls={showControls}
        toggle={toggle}
        toggleFull={toggleFull}
      />
    </div>
  );
}

export function VideoStill({
  src,
  poster,
  width,
  height,
  alt,
  className,
  controls = true,
  fullscreen = true,
}: {
  src: string;
  poster: string | null;
  width: number;
  height: number;
  alt: string;
  className?: string;
  controls?: boolean;
  fullscreen?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const { frame, lit, full, open, showControls, holdOpen, toggleFull } = usePlayerChrome(playing);

  // iPhone: hand the video to the phone's own full-screen player. It needs the file's first details loaded,
  // so before that the page-filling overlay is used instead.
  function nativeFullscreen() {
    const node = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!node || typeof node.webkitEnterFullscreen !== "function") return false;
    if (!node.getAttribute("src")) {
      node.src = src;
      setStarted(true);
    }
    if (node.readyState < 1) return false;
    try {
      node.webkitEnterFullscreen();
      return true;
    } catch {
      return false;
    }
  }

  return (
    <PlayerStage
      frame={frame}
      video={video}
      src={src}
      poster={poster}
      alt={alt}
      className={className}
      width={width}
      height={height}
      controls={controls}
      fullscreen={fullscreen}
      lit={lit}
      full={full}
      open={open}
      started={started}
      playing={playing}
      hidden={!playing || lit ? "opacity-100" : "pointer-events-none opacity-0"}
      showControls={showControls}
      toggle={() => {
        const node = video.current;
        const pausing = Boolean(node?.getAttribute("src") && node.paused === false);
        if (pausing) holdOpen();
        else showControls();
        playOrPause(node, src, () => setStarted(true), setPlaying);
      }}
      toggleFull={() => toggleFull(nativeFullscreen)}
      onPlaying={setPlaying}
      onPause={holdOpen}
    />
  );
}
