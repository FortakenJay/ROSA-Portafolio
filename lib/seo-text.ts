// Small text helpers for meta tags and structured data. No imports, so `npm test` can load this file directly.

// Search results show about 155 to 160 characters of a description. Cut at a word, never mid-word.
export function clip(text: string, max = 158) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  const head = space > max / 2 ? cut.slice(0, space) : cut;
  return `${head.replace(/[\s,;:.\-–—]+$/, "")}…`;
}

// JSON for a <script type="application/ld+json"> tag. Text from the editor cannot close the tag or open a comment.
export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/[\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16)}`);
}

// Join a few names into a readable list: "A", "A and B", "A, B, and C".
export function listOf(names: string[]) {
  const clean = names.map((name) => name.trim()).filter(Boolean);
  if (clean.length <= 1) return clean.join("");
  if (clean.length === 2) return `${clean[0]} and ${clean[1]}`;
  return `${clean.slice(0, -1).join(", ")}, and ${clean.at(-1)}`;
}
