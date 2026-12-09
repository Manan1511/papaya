import { AdminShell } from "../../../components/admin/shell";
import { WordingForm } from "../../../components/admin/wording-form";
import { requireAdmin } from "../../../lib/auth/session";
import { ensureFormsEntry } from "../../../lib/cms/forms";

export default async function AdminProductPage() {
  await requireAdmin();
  const entry = await ensureFormsEntry();

  return (
    <AdminShell title="Product page">
      <WordingForm section="product" settings={entry.published ?? entry.draft} />
    </AdminShell>
  );
}
