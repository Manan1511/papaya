"use client";

import { useState } from "react";
import { Button } from "../ui/button";

type Category = { handle: string; title: string };

// The order of the homepage categories. It travels with the form as JSON, so nothing changes on the live
// homepage until the entry is saved and published.
export function CategoryOrderField({ initial }: { initial: Category[] }) {
  const [categories, setCategories] = useState(initial);

  function move(from: number, to: number) {
    setCategories((current) => {
      const next = [...current];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  }

  if (categories.length === 0) {
    return (
      <>
        <input type="hidden" name="categoryOrder" value="[]" />
        <p className="font-body text-label-md text-on-surface-variant">No collections with products yet.</p>
      </>
    );
  }

  return (
    <>
      <input type="hidden" name="categoryOrder" value={JSON.stringify(categories.map((category) => category.handle))} />
      <ol className="space-y-2">
        {categories.map((category, index) => (
          <li key={category.handle} className="flex flex-wrap items-center gap-2 rounded-lg border border-outline-variant p-3">
            <span className="min-w-0 flex-1 font-body text-body-md text-on-surface">
              {index + 1}. {category.title}
            </span>
            <Button variant="secondary" aria-label={`Move ${category.title} up`} disabled={index === 0} onClick={() => move(index, index - 1)}>
              Up
            </Button>
            <Button
              variant="secondary"
              aria-label={`Move ${category.title} down`}
              disabled={index === categories.length - 1}
              onClick={() => move(index, index + 1)}
            >
              Down
            </Button>
          </li>
        ))}
      </ol>
    </>
  );
}
