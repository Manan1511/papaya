import { AdminShell } from "../../../components/admin/shell";
import { requireAdmin } from "../../../lib/auth/session";
import { ensureShippingEntry } from "../../../lib/cms/shipping";
import { ShippingForm } from "./shipping-form";

export default async function AdminShipping() {
  await requireAdmin();
  const entry = await ensureShippingEntry();

  return (
    <AdminShell title="Shipping">
      <p className="font-body text-body-md text-on-surface-variant">
        What checkout charges for delivery. Saving takes effect straight away.
      </p>
      <ShippingForm entry={{ id: entry.id, updatedAt: entry.updatedAt }} initial={entry.published ?? entry.draft} />
    </AdminShell>
  );
}
