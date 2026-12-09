"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "../../lib/auth/session";
import { CMS_TAG, ConflictError, NotFoundError, publishEntry, saveDraft } from "../../lib/cms/entries";
import { ensureFormsEntry } from "../../lib/cms/forms";
import { FORMS_SLUG, formsKind } from "../../lib/cms/model";
import { formsSettingsSchema } from "../../lib/forms";
import { listAllReviews, listMessages, REVIEWS_TAG, remove, setMessageRead, setReviewStatus } from "../../lib/submissions";
import { firstIssue, readText } from "./form-data";

export type WordingState = { error?: string; message?: string };

// The fields one admin page edits; the rest of the wording is kept as it is.
function changesFor(formData: FormData) {
  const section = readText(formData, "section");

  if (section === "product") {
    return {
      productShippingTitle: readText(formData, "productShippingTitle"),
      productShippingNote: readText(formData, "productShippingNote"),
      productFounderTitle: readText(formData, "productFounderTitle"),
      productFounderNote: readText(formData, "productFounderNote"),
    };
  }
  if (section === "reviews") {
    return {
      reviewsOpen: formData.get("reviewsOpen") === "on",
      reviewsTitle: readText(formData, "reviewsTitle"),
      reviewsIntro: readText(formData, "reviewsIntro"),
      reviewsEmpty: readText(formData, "reviewsEmpty"),
      reviewThanks: readText(formData, "reviewThanks"),
    };
  }
  return {
    contactOpen: formData.get("contactOpen") === "on",
    contactTitle: readText(formData, "contactTitle"),
    contactIntro: readText(formData, "contactIntro"),
    contactEmail: readText(formData, "contactEmail").trim(),
    contactPhone: readText(formData, "contactPhone"),
    contactTopics: readText(formData, "contactTopics")
      .split("\n")
      .map((topic) => topic.trim())
      .filter(Boolean),
    contactThanks: readText(formData, "contactThanks"),
  };
}

// Saving takes effect at once.
export async function saveWording(_previous: WordingState, formData: FormData): Promise<WordingState> {
  await requireAdmin();

  const entry = await ensureFormsEntry();
  const current = entry.published ?? entry.draft;
  const changes = changesFor(formData);

  const settings = formsSettingsSchema.safeParse({ ...current, ...changes });
  if (!settings.success) return { error: firstIssue(settings.error) };

  try {
    const drafted = await saveDraft(formsKind, { id: entry.id, updatedAt: entry.updatedAt, slug: FORMS_SLUG, content: settings.data });
    await publishEntry(formsKind, { id: entry.id, updatedAt: drafted });
    updateTag(CMS_TAG);
    revalidatePath("/", "layout");
    return { message: "Saved. The site shows this now." };
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return { error: error.message };
    console.error("Saving the form wording failed", error);
    return { error: "The wording couldn't be saved. Try again." };
  }
}

const moderation = z.object({ id: z.string(), do: z.enum(["approved", "rejected", "delete"]) });

export async function moderateReview(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = moderation.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  // The id has to name a review, so this can't be turned on any other entry.
  if (!(await listAllReviews()).some((review) => review.id === parsed.data.id)) return;

  if (parsed.data.do === "delete") await remove(parsed.data.id);
  else await setReviewStatus(parsed.data.id, parsed.data.do);
  updateTag(REVIEWS_TAG);
  revalidatePath("/admin/reviews");
}

const inbox = z.object({ id: z.string(), do: z.enum(["read", "unread", "delete"]) });

export async function handleMessage(formData: FormData): Promise<void> {
  await requireAdmin();
  const parsed = inbox.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  if (!(await listMessages()).some((message) => message.id === parsed.data.id)) return;

  if (parsed.data.do === "delete") await remove(parsed.data.id);
  else await setMessageRead(parsed.data.id, parsed.data.do === "read");
  revalidatePath("/admin/inbox");
}
