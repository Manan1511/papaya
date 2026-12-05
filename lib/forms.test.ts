import { describe, expect, it } from "vitest";
import { averageRating, contactMessageSchema, formsDefaults, formsSettingsSchema, reviewSubmissionSchema } from "./forms";

const review = {
  productId: "gid://shopify/Product/1",
  rating: "5",
  body: "Lovely piece, wears well.",
  name: "Asha",
  email: " Asha@Example.com ",
};

describe("forms", () => {
  it("ships defaults that pass their own rules", () => {
    expect(formsSettingsSchema.safeParse(formsDefaults).success).toBe(true);
  });

  it("tidies a review and refuses a rating outside one to five", () => {
    expect(reviewSubmissionSchema.parse(review)).toMatchObject({ rating: 5, email: "asha@example.com", title: "" });
    for (const rating of ["0", "6", "4.5", ""]) {
      expect(reviewSubmissionSchema.safeParse({ ...review, rating }).success).toBe(false);
    }
    expect(reviewSubmissionSchema.safeParse({ ...review, productId: "1" }).success).toBe(false);
  });

  it("refuses an empty or oversized message", () => {
    const message = { name: "Asha", email: "asha@example.com", message: "Where is my order?" };
    expect(contactMessageSchema.safeParse(message).success).toBe(true);
    expect(contactMessageSchema.safeParse({ ...message, message: "hi" }).success).toBe(false);
    expect(contactMessageSchema.safeParse({ ...message, message: "a".repeat(2001) }).success).toBe(false);
  });

  it("averages to one decimal", () => {
    expect(averageRating([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toBe(4.3);
    expect(averageRating([])).toBeNull();
  });
});
