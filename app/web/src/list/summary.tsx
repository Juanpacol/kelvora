import type { Api, InvoiceStatus } from "../api/api.ts";
import { Loading } from "../loading.tsx";
import { useLanguage } from "../texts/language.tsx";
import { Chart } from "./chart.tsx";
import { useInvoices } from "./invoice-list.tsx";

const STATUSES: InvoiceStatus[] = ["in_review", "pending", "failed", "approved", "rejected"];
// shortcut: the API lists only the newest 100, count in the API when there are more.
const MAX_LISTED = 100;

/** How many invoices have each status, in numbers and in bars, whatever the filter of the list. */
export function Summary({ api }: { api: Api }) {
  const { texts } = useLanguage();
  const { invoices, error, retry } = useInvoices(api);

  const counts = STATUSES.map((status) => ({
    status,
    count: invoices?.filter((invoice) => invoice.status === status).length ?? 0,
  }));

  return (
    <div className="overview">
      <section className="card summary" aria-labelledby="summary">
        <h2 id="summary">{texts.summary.title}</h2>
        {!error && !invoices && <Loading />}
        {invoices && (
          <dl>
            {counts.map(({ status, count }) => (
              <div key={status}>
                <dt>{texts.status[status]}</dt>
                <dd>{count}</dd>
              </div>
            ))}
          </dl>
        )}
        {invoices && invoices.length >= MAX_LISTED && <p className="limits">{texts.summary.newest(MAX_LISTED)}</p>}
        {/* The list already announces the error, so this one is not an alert. */}
        {error && (
          <>
            <p>{texts.summary.failed}</p>
            <button type="button" onClick={retry}>
              {texts.retry}
            </button>
          </>
        )}
      </section>
      {invoices && <Chart counts={counts} />}
    </div>
  );
}
