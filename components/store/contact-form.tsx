"use client";

import { type FormEvent, startTransition, useActionState } from "react";
import { sendMessage, type SubmitState } from "../../app/(store)/contact/actions";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

const fieldLabel = "flex flex-col gap-2 font-label text-label-md text-on-surface";
const fieldClass =
  "rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface disabled:opacity-50";

// A box off screen that only scripts fill in.
export function Honeypot() {
  return (
    <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px" />
  );
}

export function ContactForm({ topics, thanks }: { topics: string[]; thanks: string }) {
  const [state, action, pending] = useActionState(sendMessage, {} as SubmitState);

  // Submitted by hand rather than as a form action, so React doesn't empty the boxes when the server
  // asks for a correction.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  if (state.ok) {
    return (
      <p role="status" className="h-fit max-w-xl rounded-lg bg-secondary-fixed p-4 font-body text-body-lg text-on-secondary-fixed">
        {thanks}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="relative flex max-w-xl flex-col gap-5">
      <Honeypot />
      <label className={fieldLabel}>
        Name
        <Input name="name" autoComplete="name" required maxLength={60} />
      </label>
      <label className={fieldLabel}>
        Email
        <Input type="email" name="email" autoComplete="email" required maxLength={100} />
      </label>
      {topics.length > 0 && (
        <label className={fieldLabel}>
          Topic
          <select name="subject" className={fieldClass}>
            {topics.map((topic) => (
              <option key={topic}>{topic}</option>
            ))}
          </select>
        </label>
      )}
      <label className={fieldLabel}>
        Message
        <textarea name="message" rows={5} required minLength={10} maxLength={2000} className={fieldClass} />
      </label>
      {state.error && (
        <p role="alert" className="font-body text-body-md text-error">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
