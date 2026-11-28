import assert from "node:assert/strict";
import test from "node:test";
import { embedOf, embedSrc } from "../lib/embeds.ts";

test("a saved link becomes a player address on the three allowed sites only", () => {
  const video = embedOf({ provider: "youtube", id: "dQw4w9WgXcQ", poster: "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg" });
  assert.ok(video);
  assert.equal(embedSrc(video), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1");
  assert.equal(video.poster, "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg");

  const deck = embedOf({ provider: "slides", id: "e/2PACX-1vRkg3mcWxHu5ZEoeeW7XUOKTMG4yc9X5", poster: null });
  assert.ok(deck);
  assert.match(embedSrc(deck), /^https:\/\/docs\.google\.com\/presentation\/d\/e\/2PACX-[^/]+\/embed\?/);

  const speaker = embedOf({ provider: "speakerdeck", id: "71460dd5236a443abc987d7c30935aa0" });
  assert.ok(speaker);
  assert.equal(embedSrc(speaker), "https://speakerdeck.com/player/71460dd5236a443abc987d7c30935aa0");
});

test("a row that was tampered with is dropped instead of framed", () => {
  for (const value of [
    null,
    "youtube",
    { provider: "vimeo", id: "123" },
    { provider: "youtube", id: "dQw4w9WgXcQ\"><script>" },
    { provider: "youtube", id: "../../evil" },
    { provider: "slides", id: "e/../../../evil.example" },
    { provider: "speakerdeck", id: "not-a-hex-id" },
  ]) {
    assert.equal(embedOf(value), null, JSON.stringify(value));
  }
  const odd = embedOf({ provider: "youtube", id: "dQw4w9WgXcQ", poster: "https://evil.example/x.jpg" });
  assert.equal(odd?.poster, null);
});
