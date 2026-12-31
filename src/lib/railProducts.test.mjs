// Run: node --test src/lib/railProducts.test.mjs  (Node >= 22.18 strips TS types)
import assert from "node:assert/strict";
import { test } from "node:test";
import { selectRailProducts } from "./railProducts.ts";

const product = (id) => ({ _id: id, name: `Product ${id}` });
const ids = (products) => products.map((p) => p._id);

const CATALOGUE = Object.freeze(["a", "b", "c", "d", "e"].map(product));

test("without a member set, takes the catalogue in its own order", () => {
  assert.deepEqual(ids(selectRailProducts(CATALOGUE, null, [], 3)), ["a", "b", "c"]);
});

test("a member set keeps only its products, in catalogue order", () => {
  const members = new Set(["d", "b"]);
  assert.deepEqual(ids(selectRailProducts(CATALOGUE, members, [], 10)), ["b", "d"]);
});

test("pinned products come first, in the pinned order", () => {
  assert.deepEqual(
    ids(selectRailProducts(CATALOGUE, null, ["d", "b"], 4)),
    ["d", "b", "a", "c"]
  );
});

test("a pinned product is not repeated among the rest", () => {
  const picked = ids(selectRailProducts(CATALOGUE, null, ["c"], 10));
  assert.deepEqual(picked, ["c", "a", "b", "d", "e"]);
});

test("a product pinned twice appears once", () => {
  assert.deepEqual(ids(selectRailProducts(CATALOGUE, null, ["b", "b"], 2)), ["b", "a"]);
});

test("a pinned id missing from the catalogue is ignored", () => {
  assert.deepEqual(ids(selectRailProducts(CATALOGUE, null, ["zz", "b"], 2)), ["b", "a"]);
});

test("a pinned product outside the member set is still shown", () => {
  const members = new Set(["a"]);
  assert.deepEqual(ids(selectRailProducts(CATALOGUE, members, ["e"], 10)), ["e", "a"]);
});

test("the limit also caps the pinned products", () => {
  assert.deepEqual(ids(selectRailProducts(CATALOGUE, null, ["e", "d", "c"], 2)), ["e", "d"]);
});

test("an empty member set leaves only the pinned products", () => {
  assert.deepEqual(ids(selectRailProducts(CATALOGUE, new Set(), ["c"], 10)), ["c"]);
  assert.deepEqual(selectRailProducts(CATALOGUE, new Set(), [], 10), []);
});

test("products without an id are skipped", () => {
  const catalogue = [{ name: "no id" }, { _id: "", name: "empty id" }, product("a")];
  assert.deepEqual(ids(selectRailProducts(catalogue, null, [], 10)), ["a"]);
});

test("does not mutate its inputs", () => {
  const pinned = Object.freeze(["b"]);
  const members = new Set(["a", "b"]);
  selectRailProducts(CATALOGUE, members, pinned, 10);
  assert.deepEqual(ids(CATALOGUE), ["a", "b", "c", "d", "e"]);
  assert.deepEqual([...members], ["a", "b"]);
});
