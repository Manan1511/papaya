"use server";

import { getFormsSettings } from "../../../lib/cms/forms";
import { contactMessageSchema } from "../../../lib/forms";
import { maySubmit, saveMessage } from "../../../lib/submissions";

export type SubmitState = { ok?: boolean; error?: string };

export async function sendMessage(_previous: SubmitState, formData: FormData): Promise<SubmitState> {
  // A field people never see. Anything that fills it is a script, and is told it worked.
  if (formData.get("website")) return { ok: true };
  if (!(await getFormsSettings()).contactOpen) return { error: "The contact form is closed just now." };

  const parsed = contactMessageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  if (!(await maySubmit("contact"))) return { error: "That's a lot of messages. Please try again in a few minutes." };

  try {
    await saveMessage(parsed.data);
    return { ok: true };
  } catch (error) {
    console.error("Saving a contact message failed", error instanceof Error ? error.message : error);
    return { error: "We couldn't send that. Please try again, or email us instead." };
  }
}
