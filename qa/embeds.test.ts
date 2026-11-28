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

test("a Vimeo video plays from player.vimeo.com, keeping an unlisted hash", () => {
  const open = embedOf({ provider: "vimeo", id: "76979871", poster: "https://i.vimeocdn.com/video/452001751-abc-d_1280" });
  assert.ok(open);
  assert.equal(embedSrc(open), "https://player.vimeo.com/video/76979871?autoplay=1&dnt=1&title=0&byline=0&portrait=0");
  assert.equal(open.poster, "https://i.vimeocdn.com/video/452001751-abc-d_1280");

  const unlisted = embedOf({ provider: "vimeo", id: "76979871", hash: "a1b2c3d4e5", poster: null });
  assert.ok(unlisted);
  assert.equal(embedSrc(unlisted), "https://player.vimeo.com/video/76979871?h=a1b2c3d4e5&autoplay=1&dnt=1&title=0&byline=0&portrait=0");

  assert.equal(embedOf({ provider: "vimeo", id: "76979871", hash: "x&autoplay=0" }), null);
  assert.equal(embedOf({ provider: "vimeo", id: "abc" }), null);
});

test("a row that was tampered with is dropped instead of framed", () => {
  for (const value of [
    null,
    "youtube",
    { provider: "dailymotion", id: "123" },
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
