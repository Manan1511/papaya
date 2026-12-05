"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "../../../lib/auth/session";
import { CMS_TAG, ConflictError, NotFoundError, publishEntry, saveDraft } from "../../../lib/cms/entries";
import { SHIPPING_SLUG, shippingKind } from "../../../lib/cms/model";
import { type ShippingSettings, shippingSettingsSchema } from "../../../lib/shipping";
import { firstIssue, readText } from "../form-data";

export type ShippingFormState = { error?: string; message?: string; updatedAt?: string; saved?: ShippingSettings };

// An empty box reads as "not a number", so a charge can't be saved as zero by leaving it blank.
const amount = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));

// Saving takes effect at once: charges have no draft stage to forget about.
export async function saveShipping(_previous: ShippingFormState, formData: FormData): Promise<ShippingFormState> {
  await requireAdmin();

  const freeFrom = readText(formData, "freeFrom").trim();
  const settings = shippingSettingsSchema.safeParse({
    standardFee: amount(readText(formData, "standardFee")),
    remoteFee: amount(readText(formData, "remoteFee")),
    freeFrom: freeFrom === "" ? null : Number(freeFrom),
    remoteStates: formData.getAll("remoteStates"),
    remotePins: readText(formData, "remotePins").split(/[\s,]+/).filter(Boolean),
  });
  if (!settings.success) return { error: firstIssue(settings.error) };

  const id = readText(formData, "id");
  try {
    const drafted = await saveDraft(shippingKind, {
      id,
      updatedAt: readText(formData, "updatedAt"),
      slug: SHIPPING_SLUG,
      content: settings.data,
    });
    const updatedAt = await publishEntry(shippingKind, { id, updatedAt: drafted });
    updateTag(CMS_TAG);
    revalidatePath("/", "layout");
    return { message: "Saved. Checkout charges this now.", updatedAt, saved: settings.data };
  } catch (error) {
    if (error instanceof ConflictError || error instanceof NotFoundError) return { error: error.message };
    console.error("Saving the shipping charges failed", error);
    return { error: "The shipping charges couldn't be saved. Try again." };
  }
}
