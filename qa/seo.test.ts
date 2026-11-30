import assert from "node:assert/strict";
import test from "node:test";
import { clip, listOf, serializeJsonLd } from "../lib/seo-text.ts";

test("a description fits a search result and ends on a whole word", () => {
  const short = "Rosa Chen Liang, artist and illustrator.";
  assert.equal(clip(short), short);
  assert.equal(clip("  spaced \n\n out   text "), "spaced out text");

  const long = Array.from({ length: 80 }, (_, index) => `word${index}`).join(" ");
  const cut = clip(long);
  assert.ok(cut.length <= 158, `too long: ${cut.length}`);
  assert.ok(cut.length > 120, `too much cut: ${cut}`);
  assert.ok(cut.startsWith("word0 word1 word2"), cut);
  assert.ok(cut.endsWith("…"), cut);
  // The kept text is the start of the input, cut where a word ends.
  assert.ok(long.startsWith(cut.slice(0, -1)) && long[cut.length - 1] === " ", `cut mid-word: ${cut}`);

  const unbroken = "x".repeat(300);
  const hard = clip(unbroken);
  assert.ok(hard.length <= 158 && hard.length > 100, `bad length: ${hard.length}`);
  assert.ok(hard.endsWith("…") && unbroken.startsWith(hard.slice(0, -1)), hard);
});

test("structured data cannot close its script tag", () => {
  const hostile = {
    name: "</script><script>alert(1)</script>",
    note: "<!-- & -->",
    separators: "a\u2028b\u2029c",
  };
  const out = serializeJsonLd(hostile);
  assert.ok(!out.includes("<"), out);
  assert.ok(!out.includes(">"), out);
  assert.ok(!out.includes("&"), out);
  assert.ok(!out.includes("\u2028") && !out.includes("\u2029"), out);
  assert.deepEqual(JSON.parse(out), hostile);
});

test("names read as a sentence", () => {
  assert.equal(listOf([]), "");
  assert.equal(listOf(["Night Orchard"]), "Night Orchard");
  assert.equal(listOf(["Night Orchard", "Glass Saint"]), "Night Orchard and Glass Saint");
  assert.equal(listOf(["Night Orchard", " ", "Glass Saint", "Ribbon Room"]), "Night Orchard, Glass Saint, and Ribbon Room");
});
