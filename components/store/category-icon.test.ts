import { describe, expect, it } from "vitest";
import { drawingFor } from "./category-icon";

describe("drawingFor", () => {
  it("tells earrings from rings and a style from a kind of piece", () => {
    expect(["Necklaces", "Earrings", "Rings", "Bracelets", "Anklets"].map(drawingFor)).toEqual([
      "necklace",
      "earrings",
      "ring",
      "bracelet",
      "anklet",
    ]);
    expect(drawingFor("The long edits")).toBe("long");
    expect(drawingFor("Everyday Minimal Jewellery")).toBe("minimal");
  });

  it("draws tie-up styles, and a charm for a name it doesn't know", () => {
    expect(drawingFor("Tie Me Three")).toBe("tie");
    expect(drawingFor("Scarf Necklaces")).toBe("tie");
    expect(drawingFor("The Amalfi Edit")).toBe("charm");
  });
});
