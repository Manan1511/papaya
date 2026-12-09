"use client";

import { type FormEvent, startTransition, useActionState } from "react";
import { saveWording, type WordingState } from "../../app/admin/forms-actions";
import type { FormsSettings } from "../../lib/forms";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { EntryMessage } from "./entry-actions";
import { Field, fieldClass, Panel } from "./ui";

// The wording around one of the public forms, and the switch that opens or closes it.
export function WordingForm({ section, settings }: { section: "contact" | "reviews" | "product"; settings: FormsSettings }) {
  const [state, action, pending] = useActionState(saveWording, {} as WordingState);

  // Submitted by hand, so React doesn't put the boxes back to what they were when the page loaded.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  const input = (name: keyof FormsSettings, label: string, max: number) => (
    <Field label={label}>
      <Input name={name} defaultValue={String(settings[name])} maxLength={max} />
    </Field>
  );
  const area = (name: string, label: string, value: string, rows = 2) => (
    <Field label={label}>
      <textarea name={name} rows={rows} defaultValue={value} className={fieldClass} />
    </Field>
  );
  const toggle = (name: "contactOpen" | "reviewsOpen", label: string) => (
    <label className="flex items-center gap-2 font-label text-label-md text-on-surface">
      <input type="checkbox" name={name} defaultChecked={settings[name]} className="size-4 accent-primary" />
      {label}
    </label>
  );

  return (
    <form onSubmit={submit}>
      <input type="hidden" name="section" value={section} />
      <Panel title="Wording on the site">
        {section === "product" ? (
          <>
            <p className="font-body text-label-md text-on-surface-variant">
              The dropdowns under the buy button on every product page. Leave a dropdown's text empty to hide it. Keep the
              shipping text in step with the charges on the Shipping page.
            </p>
            {input("productShippingTitle", "Shipping dropdown title", 60)}
            {area("productShippingNote", "Shipping dropdown text", settings.productShippingNote, 6)}
            {input("productFounderTitle", "Founder dropdown title", 60)}
            {area("productFounderNote", "Founder dropdown text", settings.productFounderNote, 6)}
          </>
        ) : section === "contact" ? (
          <>
            {toggle("contactOpen", "Show the contact form")}
            {input("contactTitle", "Page title", 120)}
            {area("contactIntro", "Text under the title", settings.contactIntro)}
            {input("contactEmail", "Contact email shown", 100)}
            {input("contactPhone", "Contact phone shown", 40)}
            {area("contactTopics", "Topics in the form, one per line", settings.contactTopics.join("\n"), 4)}
            {area("contactThanks", "Message after sending", settings.contactThanks)}
          </>
        ) : (
          <>
            {toggle("reviewsOpen", "Let shoppers leave reviews")}
            {input("reviewsTitle", "Reviews page title", 120)}
            {area("reviewsIntro", "Text under the title", settings.reviewsIntro)}
            {input("reviewsEmpty", "Text when there are no reviews", 200)}
            {area("reviewThanks", "Message after a review is sent", settings.reviewThanks)}
          </>
        )}
        <EntryMessage error={state.error} message={state.message} />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save wording"}
        </Button>
      </Panel>
    </form>
  );
}
