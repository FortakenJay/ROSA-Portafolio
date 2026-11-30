import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState, type RefObject } from "react";

// Full screen for the reel and the video player.
// Safari on iPhone has no Fullscreen API for ordinary elements, only for a bare <video>. Where the API is missing
// or refuses, a video can open in the phone's own player, and anything else fills the page with a fixed overlay.
// The scroll animation moves each plate with a CSS transform, and a transformed ancestor traps position: fixed
// inside it, so the plate is held still (globals.css: [data-filling]) while one of its pictures fills the screen.

function canRequestFullscreen(node: HTMLElement) {
  return document.fullscreenEnabled === true && typeof node.requestFullscreen === "function";
}

function plateOf(node: HTMLElement) {
  const plate = node.closest("[data-flow='plate']");
  return plate instanceof HTMLElement ? plate : null;
}

function holdPlate(node: HTMLElement) {
  const plate = plateOf(node);
  if (!plate) return;
  plate.dataset.filling = "true";
  plate.style.transform = "none";
}

function releasePlate(node: HTMLElement) {
  const plate = plateOf(node);
  if (!plate) return;
  delete plate.dataset.filling;
  plate.style.transform = "";
  ScrollTrigger.refresh();
}

// Lock the page behind the overlay. Returns the undo.
function lockPage() {
  const html = document.documentElement;
  const previous = { html: html.style.overflow, body: document.body.style.overflow };
  html.style.overflow = "hidden";
  document.body.style.overflow = "hidden";
  return () => {
    html.style.overflow = previous.html;
    document.body.style.overflow = previous.body;
  };
}

// `target` fills the screen: the browser's Fullscreen API where there is one, else `native` when given (the iPhone's
// own video player), else the page-filling overlay, after which `onFill` runs. `full` is the browser's full screen,
// `open` the overlay; `toggle` enters or leaves whichever applies.
export function useFillScreen(target: RefObject<HTMLElement | null>, onFill: () => void) {
  // A second tap while the browser is still answering the first request is ignored.
  const requesting = useRef(false);
  const [full, setFull] = useState(false);
  const [open, setOpen] = useState(false);

  // Leaving the browser's full screen (button, Escape, or a gesture) puts the plate back in the scroll animation.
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

  // While the overlay is open, the page behind it is locked and Escape closes it.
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

  async function toggle(native?: () => boolean) {
    const node = target.current;
    if (!node || requesting.current) return;
    if (document.fullscreenElement === node) {
      try {
        await document.exitFullscreen();
      } catch {
        setFull(false);
        releasePlate(node);
      }
      return;
    }
    if (open) {
      setOpen(false);
      releasePlate(node);
      return;
    }
    holdPlate(node);
    if (canRequestFullscreen(node)) {
      requesting.current = true;
      try {
        await node.requestFullscreen();
        return;
      } catch {
        // Fall through to the phone's player or the overlay, unless full screen happened anyway.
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
    onFill();
  }

  return { full, open, toggle };
}
