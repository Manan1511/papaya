import { describe, expect, it } from "vitest";
import { orderCollections } from "./collection-order";

const collections = ["a", "b", "c", "d"].map((handle) => ({ handle }));
const handles = (order: string[]) => orderCollections(collections, order).map((collection) => collection.handle);

describe("orderCollections", () => {
  it("puts listed collections first and keeps the rest as they were", () => {
    expect(handles(["c", "a"])).toEqual(["c", "a", "b", "d"]);
  });

  it("ignores a handle that no longer exists, and changes nothing with no order", () => {
    expect(handles(["gone", "d"])).toEqual(["d", "a", "b", "c"]);
    expect(handles([])).toEqual(["a", "b", "c", "d"]);
  });
});
