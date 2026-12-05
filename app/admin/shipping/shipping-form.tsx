"use client";

import { useActionState } from "react";
import { EntryMessage } from "../../../components/admin/entry-actions";
import { Field, fieldClass, Panel } from "../../../components/admin/ui";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { INDIAN_STATES } from "../../../lib/checkout/schema";
import type { ShippingSettings } from "../../../lib/shipping";
import { saveShipping, type ShippingFormState } from "./actions";

const initialState: ShippingFormState = {};

export function ShippingForm({ entry, initial }: { entry: { id: string; updatedAt: string }; initial: ShippingSettings }) {
  const [state, action, pending] = useActionState(saveShipping, initialState);
  const settings = state.saved ?? initial;
  const updatedAt = state.updatedAt ?? entry.updatedAt;

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="id" value={entry.id} />
      <input type="hidden" name="updatedAt" value={updatedAt} />

      {/* Rebuilt after each save, so the form's own reset can't bring back the old numbers. */}
      <div key={updatedAt} className="space-y-6">
        <Panel title="Charges">
          <Field label="Standard shipping (₹)">
            <Input name="standardFee" type="number" min={0} step={1} required defaultValue={settings.standardFee} />
          </Field>
          <Field label="Remote locations (₹)">
            <Input name="remoteFee" type="number" min={0} step={1} required defaultValue={settings.remoteFee} />
          </Field>
          <Field label="Free shipping for orders of this amount or more (₹). Leave empty for none.">
            <Input name="freeFrom" type="number" min={1} step={1} defaultValue={settings.freeFrom ?? ""} />
          </Field>
        </Panel>

        <Panel title="Remote locations">
          <fieldset className="space-y-3">
            <legend className="font-label text-label-md text-on-surface">States that pay the remote charge</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {INDIAN_STATES.map((place) => (
                <label key={place.code} className="flex items-center gap-2 font-body text-body-md text-on-surface">
                  <input
                    type="checkbox"
                    name="remoteStates"
                    value={place.code}
                    defaultChecked={settings.remoteStates.includes(place.code)}
                    className="size-4 accent-primary"
                  />
                  {place.name}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Other remote PIN codes. Enter a whole PIN, or its first 3 or more digits, separated by commas.">
            <textarea name="remotePins" rows={3} defaultValue={settings.remotePins.join(", ")} className={fieldClass} />
          </Field>
        </Panel>
      </div>

      <EntryMessage error={state.error} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save shipping charges"}
      </Button>
    </form>
  );
}
