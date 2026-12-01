import { useEffect, useRef, useState, type RefObject } from "react";

// What the reel, the video player and the embed share: the look of their controls, and controls that fade while
// something plays. Full screen lives in components/fill-screen.ts.

// Every control: a round or square button over the picture that fades in and out.
export const controlLook =
  "player-control absolute z-10 grid place-items-center transition-opacity duration-500 motion-reduce:transition-none";

// The play disc in the middle of the picture.
export const playDisc = "player-play top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full";

export function shownWhen(visible: boolean) {
  return visible ? "opacity-100" : "pointer-events-none opacity-0";
}

const FADE_AFTER_MS = 1600;

function stopFade(idle: RefObject<number | null>) {
  if (idle.current === null) return;
  window.clearTimeout(idle.current);
  idle.current = null;
}

function startFade(idle: RefObject<number | null>, playing: RefObject<boolean>, setLit: (lit: boolean) => void) {
  stopFade(idle);
  idle.current = window.setTimeout(() => {
    idle.current = null;
    if (playing.current) setLit(false);
  }, FADE_AFTER_MS);
}

// Controls are lit on activity and fade out a moment later while something plays.
// `held` keeps them lit after activity (keyboard focus); starting to play still fades them.
export function useFadingControls(playing: boolean, held?: RefObject<boolean>) {
  const idle = useRef<number | null>(null);
  const playingRef = useRef(playing);
  const [lit, setLit] = useState(true);

  function fadeLater() {
    stopFade(idle);
    if (!held?.current && playingRef.current) startFade(idle, playingRef, setLit);
  }

  function showControls() {
    setLit(true);
    fadeLater();
  }

  // Keep the controls lit. `stopped` marks playback as over before the player reports it, as on a pause.
  function keepLit(stopped = false) {
    if (stopped) playingRef.current = false;
    setLit(true);
    stopFade(idle);
  }

  useEffect(() => {
    playingRef.current = playing;
    if (!playing) return;
    startFade(idle, playingRef, setLit);
    return () => stopFade(idle);
  }, [playing]);

  return { lit, showControls, fadeLater, keepLit };
}
