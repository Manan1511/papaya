import { AdminShell } from "../../../components/admin/shell";
import { Panel, StatusChip } from "../../../components/admin/ui";
import { WordingForm } from "../../../components/admin/wording-form";
import { Stars } from "../../../components/store/review-card";
import { Button } from "../../../components/ui/button";
import { requireAdmin } from "../../../lib/auth/session";
import { ensureFormsEntry } from "../../../lib/cms/forms";
import { formatDateTime } from "../../../lib/format";
import { listAllReviews } from "../../../lib/submissions";
import { moderateReview } from "../forms-actions";

export default async function AdminReviews() {
  await requireAdmin();
  const [reviews, entry] = await Promise.all([listAllReviews(), ensureFormsEntry()]);
  // Waiting ones first.
  const ordered = [...reviews].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));

  return (
    <AdminShell title="Reviews">
      <Panel title="Moderation queue">
        <p className="font-body text-body-md text-on-surface-variant">
          A review appears on the site only after you approve it. Approve or reject on what it says, not on its rating.
        </p>
        {ordered.length === 0 && <p className="font-body text-body-md text-on-surface-variant">No reviews yet.</p>}
        <ul className="space-y-4">
          {ordered.map((review) => (
            <li key={review.id} className="space-y-2 rounded-lg border border-outline-variant p-4">
              <div className="flex flex-wrap items-center gap-3">
                <StatusChip status={review.status} />
                <Stars rating={review.rating} />
                <span className="font-label text-label-md text-on-surface">{review.product?.title ?? "Product removed"}</span>
              </div>
              {review.title && <p className="font-headline text-body-lg font-bold text-on-surface">{review.title}</p>}
              <p className="whitespace-pre-line font-body text-body-md text-on-surface">{review.body}</p>
              <p className="font-body text-label-md text-on-surface-variant">
                {review.name} · {review.email} · {review.createdAt && formatDateTime(review.createdAt)}
              </p>
              <form action={moderateReview} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={review.id} />
                {review.status !== "approved" && (
                  <Button type="submit" name="do" value="approved">
                    Approve
                  </Button>
                )}
                {review.status !== "rejected" && (
                  <Button type="submit" name="do" value="rejected" variant="secondary">
                    {review.status === "approved" ? "Take down" : "Reject"}
                  </Button>
                )}
                <Button type="submit" name="do" value="delete" variant="outlined">
                  Delete
                </Button>
              </form>
            </li>
          ))}
        </ul>
      </Panel>
      <WordingForm section="reviews" settings={entry.published ?? entry.draft} />
    </AdminShell>
  );
}
