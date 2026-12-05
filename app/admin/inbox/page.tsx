import { AdminShell } from "../../../components/admin/shell";
import { Panel, StatusChip } from "../../../components/admin/ui";
import { WordingForm } from "../../../components/admin/wording-form";
import { Button } from "../../../components/ui/button";
import { requireAdmin } from "../../../lib/auth/session";
import { ensureFormsEntry } from "../../../lib/cms/forms";
import { formatDateTime } from "../../../lib/format";
import { listMessages } from "../../../lib/submissions";
import { handleMessage } from "../forms-actions";

export default async function AdminInbox() {
  await requireAdmin();
  const [messages, entry] = await Promise.all([listMessages(), ensureFormsEntry()]);

  return (
    <AdminShell title="Inbox">
      <Panel title="Messages">
        <p className="font-body text-body-md text-on-surface-variant">
          Messages from the contact form arrive here. No email is sent to you, so check this page.
        </p>
        {messages.length === 0 && <p className="font-body text-body-md text-on-surface-variant">No messages yet.</p>}
        <ul className="space-y-4">
          {messages.map((message) => (
            <li key={message.id} className="space-y-2 rounded-lg border border-outline-variant p-4">
              <div className="flex flex-wrap items-center gap-3">
                <StatusChip status={message.read ? "read" : "unread"} />
                <span className="font-label text-label-md text-on-surface">{message.subject || "Message"}</span>
              </div>
              <p className="whitespace-pre-line font-body text-body-md text-on-surface">{message.message}</p>
              <p className="font-body text-label-md text-on-surface-variant">
                {message.name} ·{" "}
                <a href={`mailto:${encodeURIComponent(message.email)}`} className="link-underline text-secondary">
                  {message.email}
                </a>{" "}
                · {message.createdAt && formatDateTime(message.createdAt)}
              </p>
              <form action={handleMessage} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={message.id} />
                <Button type="submit" name="do" value={message.read ? "unread" : "read"} variant="secondary">
                  {message.read ? "Mark unread" : "Mark read"}
                </Button>
                <Button type="submit" name="do" value="delete" variant="outlined">
                  Delete
                </Button>
              </form>
            </li>
          ))}
        </ul>
      </Panel>
      <WordingForm section="contact" settings={entry.published ?? entry.draft} />
    </AdminShell>
  );
}
