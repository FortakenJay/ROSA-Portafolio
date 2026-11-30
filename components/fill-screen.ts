import { ScrollTrigger } from "gsap/ScrollTrigger";

// Full screen on phones.
// Safari on iPhone has no Fullscreen API for ordinary elements, only for a bare <video>. Where the API is missing
// or refuses, the reel and the video player fill the page with a fixed overlay instead.
// The scroll animation moves each plate with a CSS transform, and a transformed ancestor traps position: fixed
// inside it, so the plate is held still (globals.css: [data-filling]) while one of its pictures fills the screen.

export function canRequestFullscreen(node: HTMLElement) {
  return document.fullscreenEnabled === true && typeof node.requestFullscreen === "function";
}

function plateOf(node: HTMLElement) {
  const plate = node.closest("[data-flow='plate']");
  return plate instanceof HTMLElement ? plate : null;
}

export function holdPlate(node: HTMLElement) {
  const plate = plateOf(node);
  if (!plate) return;
  plate.dataset.filling = "true";
  plate.style.transform = "none";
}

export function releasePlate(node: HTMLElement) {
  const plate = plateOf(node);
  if (!plate) return;
  delete plate.dataset.filling;
  plate.style.transform = "";
  ScrollTrigger.refresh();
}

// Lock the page behind an overlay. Returns the undo.
export function lockPage() {
  const html = document.documentElement;
  const previous = { html: html.style.overflow, body: document.body.style.overflow };
  html.style.overflow = "hidden";
  document.body.style.overflow = "hidden";
  return () => {
    html.style.overflow = previous.html;
    document.body.style.overflow = previous.body;
  };
}
