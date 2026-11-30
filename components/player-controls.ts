import { useEffect, useRef, useState, type RefObject } from "react";
import { lockPage, releasePlate } from "@/components/fill-screen";

// What the reel and the video player share: controls that fade while something plays, the browser's full-screen
// state, and the page-filling overlay used where the Fullscreen API is missing (iPhone).

const FADE_AFTER_MS = 1600;

// Controls are lit on activity and fade out FADE_AFTER_MS later while playing. `held` keeps them lit (keyboard focus).
export function useFadingControls(playing: boolean, held?: RefObject<boolean>) {
  const idle = useRef<number | null>(null);
  const playingRef = useRef(playing);
  const [lit, setLit] = useState(true);

  function clearIdle() {
    if (idle.current === null) return;
    window.clearTimeout(idle.current);
    idle.current = null;
  }

  function fadeLater() {
    clearIdle();
    if (held?.current || !playingRef.current) return;
    idle.current = window.setTimeout(() => {
      idle.current = null;
      setLit(!playingRef.current);
    }, FADE_AFTER_MS);
  }

  function showControls() {
    setLit(true);
    fadeLater();
  }

  // Starting to play fades the controls after a moment; stopping keeps them as they are.
  useEffect(() => {
    playingRef.current = playing;
    if (idle.current !== null) {
      window.clearTimeout(idle.current);
      idle.current = null;
    }
    if (!playing) return;
    idle.current = window.setTimeout(() => {
      idle.current = null;
      if (playingRef.current) setLit(false);
    }, FADE_AFTER_MS);
    return () => {
      if (idle.current === null) return;
      window.clearTimeout(idle.current);
      idle.current = null;
    };
  }, [playing]);

  return { lit, setLit, playingRef, clearIdle, fadeLater, showControls };
}

// Whether `target` is the browser's full-screen element. On leaving full screen its plate rejoins the scroll animation.
export function useFullscreenFlag(target: RefObject<HTMLElement | null>) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    function onChange() {
      const node = target.current;
      const active = document.fullscreenElement === node;
      setFull(active);
      if (!active && node) releasePlate(node);
    }
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [target]);
  return [full, setFull] as const;
}

// The page-filling overlay: while open, the page behind is locked and Escape closes it.
export function usePageFill(target: RefObject<HTMLElement | null>) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const unlock = lockPage();
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      if (target.current) releasePlate(target.current);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, target]);
  return [open, setOpen] as const;
}
