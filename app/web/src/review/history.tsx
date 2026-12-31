import type { InvoiceData, InvoiceDetail } from "../api/api.ts";
import { formatMoment } from "../texts/format.ts";
import { useLanguage } from "../texts/language.tsx";

/** What happened to the invoice, oldest first. */
export function History({ invoice }: { invoice: InvoiceDetail }) {
  const { language, texts } = useLanguage();
  const changed = (before: InvoiceData, after: InvoiceData) =>
    (Object.keys(texts.field) as (keyof typeof texts.field)[])
      .filter((field) => field in after || field in before)
      .filter((field) => JSON.stringify(before[field as keyof InvoiceData]) !== JSON.stringify(after[field as keyof InvoiceData]))
      .map((field) => texts.field[field])
      .join(", ");
  const { decision } = invoice;
  const events = [
    { at: invoice.created_at, what: texts.history.uploaded },
    ...invoice.corrections.map((correction) => ({
      at: correction.corrected_at,
      what: texts.history.corrected(correction.analyst, changed(correction.before, correction.after)),
    })),
    ...(decision ? [{ at: decision.decided_at, what: texts.history[decision.outcome](decision.analyst) }] : []),
  ];
  return (
    <>
      <h3>{texts.history.title}</h3>
      <ol className="history">
        {events.map((event, index) => (
          <li key={index}>
            <span>{event.what}</span>
            <time dateTime={event.at}>{formatMoment(language, event.at)}</time>
          </li>
        ))}
      </ol>
    </>
  );
}
