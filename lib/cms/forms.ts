import "server-only";
import { unstable_rethrow } from "next/navigation";
import { type FormsSettings, formsDefaults } from "../forms";
import { createEntry, getDraftBySlug, getPublished, type StoredEntry } from "./entries";
import { FORMS_SLUG, formsKind } from "./model";

// The saved wording, or the shipped one until the admin saves any. Pages still render if it can't be read.
export async function getFormsSettings(): Promise<FormsSettings> {
  const live = await getPublished(formsKind, FORMS_SLUG).catch((error) => {
    // Next's own signals (such as "render this page per request") must not be swallowed.
    unstable_rethrow(error);
    return undefined;
  });
  return live?.content ?? formsDefaults;
}

export async function ensureFormsEntry(): Promise<StoredEntry<FormsSettings>> {
  const existing = await getDraftBySlug(formsKind, FORMS_SLUG);
  if (existing) return existing;

  await createEntry(formsKind, { slug: FORMS_SLUG, content: formsDefaults });
  const created = await getDraftBySlug(formsKind, FORMS_SLUG);
  if (!created) throw new Error("The form settings couldn't be created");
  return created;
}
