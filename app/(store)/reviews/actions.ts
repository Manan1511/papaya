"use server";

import { getFormsSettings } from "../../../lib/cms/forms";
import { reviewSubmissionSchema } from "../../../lib/forms";
import { maySubmit, saveReview } from "../../../lib/submissions";
import type { SubmitState } from "../contact/actions";

// A review waits for the admin to approve it before anyone sees it.
export async function sendReview(_previous: SubmitState, formData: FormData): Promise<SubmitState> {
  if (formData.get("website")) return { ok: true };
  if (!(await getFormsSettings()).reviewsOpen) return { error: "Reviews are closed just now." };

  const parsed = reviewSubmissionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  if (!(await maySubmit("review"))) return { error: "That's a lot of reviews. Please try again in a few minutes." };

  try {
    await saveReview(parsed.data);
    return { ok: true };
  } catch (error) {
    console.error("Saving a review failed", error instanceof Error ? error.message : error);
    return { error: "We couldn't send your review. Please try again." };
  }
}
