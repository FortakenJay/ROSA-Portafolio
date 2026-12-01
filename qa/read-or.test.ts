import assert from "node:assert/strict";
import test from "node:test";
import { readOr } from "../lib/read-or.ts";

test("a successful read passes its value through", async () => {
  assert.deepEqual(await readOr(Promise.resolve(["hare"]), []), ["hare"]);
});

test("a failed read gives back the empty value instead of throwing", async () => {
  const quiet = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(await readOr(Promise.reject(new Error("The portfolio could not be loaded.")), []), []);
    assert.equal(await readOr(Promise.reject(new Error("down")), null), null);
  } finally {
    console.error = quiet;
  }
});

test("one failed read leaves the others intact", async () => {
  const quiet = console.error;
  console.error = () => {};
  try {
    const [site, projects] = await Promise.all([readOr(Promise.reject(new Error("site down")), null), readOr(Promise.resolve(["rabbit"]), [])]);
    assert.equal(site, null);
    assert.deepEqual(projects, ["rabbit"]);
  } finally {
    console.error = quiet;
  }
});
