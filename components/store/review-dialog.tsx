"use client";

import { type FormEvent, startTransition, useActionState, useRef } from "react";
import type { SubmitState } from "../../app/(store)/contact/actions";
import { sendReview } from "../../app/(store)/reviews/actions";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { iconButtonClass } from "../ui/icon-button";
import { Input } from "../ui/input";
import { Honeypot } from "./contact-form";

const fieldLabel = "flex flex-col gap-2 font-label text-label-md text-on-surface";
const fieldClass =
  "rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface disabled:opacity-50";

export function ReviewDialog({ productId, thanks }: { productId: string; thanks: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(sendReview, {} as SubmitState);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <>
      <Button onClick={() => dialogRef.current?.showModal()}>Leave a review</Button>
      <dialog
        ref={dialogRef}
        aria-labelledby="review-dialog-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto max-h-[90dvh] w-[min(32rem,calc(100vw-2rem))] max-w-none overflow-y-auto rounded-xl bg-surface p-0 shadow-ambient-primary"
      >
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-center justify-between">
            <h2 id="review-dialog-title" className="font-headline text-headline-md text-on-surface">
              Leave a review
            </h2>
            <button type="button" aria-label="Close" onClick={() => dialogRef.current?.close()} className={iconButtonClass()}>
              <Icon name="close" />
            </button>
          </div>

          {state.ok ? (
            <p role="status" className="rounded-lg bg-secondary-fixed p-4 font-body text-body-md text-on-secondary-fixed">
              {thanks}
            </p>
          ) : (
            <form onSubmit={submit} className="relative flex flex-col gap-5">
              <Honeypot />
              <input type="hidden" name="productId" value={productId} />
              <label className={fieldLabel}>
                Rating
                <select name="rating" required defaultValue="5" className={fieldClass}>
                  {[5, 4, 3, 2, 1].map((stars) => (
                    <option key={stars} value={stars}>
                      {stars} {stars === 1 ? "star" : "stars"}
                    </option>
                  ))}
                </select>
              </label>
              <label className={fieldLabel}>
                Name (shown with your review)
                <Input name="name" autoComplete="name" required maxLength={60} />
              </label>
              <label className={fieldLabel}>
                Email (never shown)
                <Input type="email" name="email" autoComplete="email" required maxLength={100} />
              </label>
              <label className={fieldLabel}>
                Title (optional)
                <Input name="title" maxLength={100} />
              </label>
              <label className={fieldLabel}>
                Review
                <textarea name="body" rows={4} required minLength={10} maxLength={1500} className={fieldClass} />
              </label>
              {state.error && (
                <p role="alert" className="font-body text-body-md text-error">
                  {state.error}
                </p>
              )}
              <Button type="submit" disabled={pending}>
                {pending ? "Sending…" : "Submit review"}
              </Button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
