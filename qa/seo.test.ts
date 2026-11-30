import assert from "node:assert/strict";
import test from "node:test";
import { clip, listOf, serializeJsonLd } from "../lib/seo-text.ts";

test("a description fits a search result and ends on a whole word", () => {
  const short = "Rosa Chen Liang, artist and illustrator.";
  assert.equal(clip(short), short);
  assert.equal(clip("  spaced \n\n out   text "), "spaced out text");

  const long = "word ".repeat(80);
  const cut = clip(long);
  assert.ok(cut.length <= 158, `too long: ${cut.length}`);
  assert.ok(cut.endsWith("word…"), cut);

  const unbroken = "x".repeat(300);
  assert.ok(clip(unbroken).length <= 158);
});

test("structured data cannot close its script tag", () => {
  const hostile = {
    name: "</script><script>alert(1)</script>",
    note: "<!-- & -->",
    separators: "a b c",
  };
  const out = serializeJsonLd(hostile);
  assert.ok(!out.includes("<"), out);
  assert.ok(!out.includes(">"), out);
  assert.ok(!out.includes("&"), out);
  assert.ok(!out.includes(" ") && !out.includes(" "), out);
  assert.deepEqual(JSON.parse(out), hostile);
});

test("names read as a sentence", () => {
  assert.equal(listOf([]), "");
  assert.equal(listOf(["Night Orchard"]), "Night Orchard");
  assert.equal(listOf(["Night Orchard", "Glass Saint"]), "Night Orchard and Glass Saint");
  assert.equal(listOf(["Night Orchard", " ", "Glass Saint", "Ribbon Room"]), "Night Orchard, Glass Saint, and Ribbon Room");
});
