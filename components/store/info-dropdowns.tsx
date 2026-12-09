// Short notes that open under the buy button, such as shipping and a note from the founder. It uses the
// browser's own disclosure element, so it works by keyboard and without scripts. A note with no text is left out.
export function InfoDropdowns({ items }: { items: { title: string; body: string }[] }) {
  const shown = items.filter((item) => item.title.trim() !== "" && item.body.trim() !== "");
  if (shown.length === 0) return null;

  return (
    <div className="border-y border-outline-variant">
      {shown.map((item) => (
        <details key={item.title} className="group border-b border-outline-variant last:border-b-0">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-label text-label-md uppercase tracking-[0.1em] text-on-surface marker:content-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary [&::-webkit-details-marker]:hidden">
            {item.title}
            <span aria-hidden="true" className="text-[20px] leading-none text-primary">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">−</span>
            </span>
          </summary>
          <p className="whitespace-pre-line pb-4 font-body text-body-md text-on-surface-variant">{item.body}</p>
        </details>
      ))}
    </div>
  );
}
