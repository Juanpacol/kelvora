import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { type Api, ApiError, type ErrorCode, type Flag, type InvoiceStatus, type InvoiceSummary } from "../api/api.ts";
import { ErrorMessage } from "../error-message.tsx";
import { FlagBadge } from "../flag-badge.tsx";
import { Loading } from "../loading.tsx";
import { invoiceLink } from "../route.ts";
import { formatDay, formatMoney } from "../texts/format.ts";
import { useLanguage } from "../texts/language.tsx";

const REFRESH_TIME = 5_000;
const NORMAL_READ_TIME = 60 * 60 * 1000;
// shortcut: the API lists only the newest 100, filter and count in the API when there are more.
const MAX_LISTED = 100;

/** What the list shows: the flagged invoices that wait for a decision, one status, or all. */
export type View = "flagged" | "all" | InvoiceStatus;

const VIEWS: View[] = ["flagged", "in_review", "pending", "failed", "approved", "rejected", "all"];

interface Props {
  api: Api;
  view?: View;
  onView: (view: View) => void;
}

const isFlagged = ({ status, flags }: InvoiceSummary) => status === "in_review" && flags.length > 0;

const shows = (view: View) => (invoice: InvoiceSummary) =>
  view === "all" || (view === "flagged" ? isFlagged(invoice) : invoice.status === view);

/** What waits for a decision goes first, and the flagged ones before the rest. */
function priority(invoice: InvoiceSummary): number {
  return invoice.status !== "in_review" ? 2 : isFlagged(invoice) ? 0 : 1;
}

export function InvoiceList({ api, view, onView }: Props) {
  const { texts } = useLanguage();
  const { invoices, error, retry } = useInvoices(api);
  // The work comes first. Without flagged invoices there is nothing to show there.
  const shown = view ?? (invoices?.some(isFlagged) ? "flagged" : "all");
  const rows = invoices?.filter(shows(shown)).sort((a, b) => priority(a) - priority(b));

  return (
    <section aria-labelledby="invoices">
      <h2 id="invoices">{texts.list.title}</h2>
      {invoices && <Waiting invoices={invoices} />}
      {error && <ErrorMessage code={error} onRetry={retry} />}
      {!error && !invoices && <Loading />}
      {invoices && invoices.length > 0 && (
        <fieldset className="filter">
          <legend className="hidden">{texts.list.filter}</legend>
          <div className="tabs">
            {VIEWS.map((option) => (
              <label key={option}>
                <input type="radio" name="view" checked={option === shown} onChange={() => onView(option)} />
                <span>
                  {option === "flagged" ? texts.list.flagged : option === "all" ? texts.list.all : texts.status[option]}{" "}
                  <b>{invoices.filter(shows(option)).length}</b>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {rows?.length === 0 && (
        <p className="empty">
          <FileText size={20} strokeWidth={1.5} aria-hidden />
          {invoices?.length ? texts.list.noneWithStatus : texts.list.empty}
        </p>
      )}
      {rows && rows.length > 0 && (
        <table>
          <thead>
            <tr>
              <th scope="col">{texts.list.supplier}</th>
              <th scope="col">{texts.list.number}</th>
              <th scope="col">{texts.list.flags}</th>
              <th scope="col">{texts.list.why}</th>
              <th scope="col" className="total">
                {texts.list.total}
              </th>
              <th scope="col">{texts.list.status}</th>
              <th scope="col">{texts.list.uploaded}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((invoice) => (
              <Row key={invoice.id} invoice={invoice} />
            ))}
          </tbody>
        </table>
      )}
      {invoices && invoices.length >= MAX_LISTED && <p className="limits">{texts.list.newest(MAX_LISTED)}</p>}
    </section>
  );
}

/** How much waits for a decision. Each currency has its own sum. */
function Waiting({ invoices }: { invoices: InvoiceSummary[] }) {
  const { language, texts } = useLanguage();
  const review = invoices.filter((invoice) => invoice.status === "in_review");
  const flagged = review.filter(isFlagged);
  if (review.length === 0) {
    return null;
  }
  const sums = new Map<string, number>();
  for (const { total } of flagged) {
    if (total) {
      sums.set(total.currency, (sums.get(total.currency) ?? 0) + total.minor_units);
    }
  }
  const amounts = [...sums].map(([currency, minor_units]) => formatMoney(language, { currency, minor_units }));
  return <p className="waiting">{texts.waiting(review.length, flagged.length, amounts.join(" + "))}</p>;
}

/** The flag in a few words, with what the list knows about the invoice. */
function Why({ flag, total }: { flag: Flag; total: InvoiceSummary["total"] }) {
  const { language, texts } = useLanguage();
  switch (flag.type) {
    case "duplicate":
      return texts.why[flag.reason];
    case "bank_account_change":
      return texts.why.account(flag.previous_account.replace(/\s/g, "").slice(-4));
    case "unusual_amount":
      return total
        ? texts.why.amount(new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(total.minor_units / flag.median.minor_units))
        : null;
  }
}

function Row({ invoice }: { invoice: InvoiceSummary }) {
  const { language, texts } = useLanguage();
  return (
    <tr>
      <td className="supplier">
        <a href={invoiceLink(invoice.id)}>{invoice.supplier_name ?? invoice.file_name}</a>
      </td>
      <td className="number">{invoice.invoice_number ?? <Dash />}</td>
      <td className="flags">
        {invoice.flags.map((flag, index) => (
          <FlagBadge key={index} type={flag.type} />
        ))}
        {/* Says what each row without flags is waiting for. */}
        {invoice.flags.length === 0 && <span className="none">{texts.list.without[invoice.status]}</span>}
      </td>
      <td className="why">
        {invoice.flags.map((flag, index) => (
          <p key={index}>
            <Why flag={flag} total={invoice.total} />
          </p>
        ))}
      </td>
      <td className="total">{invoice.total ? formatMoney(language, invoice.total) : <Dash />}</td>
      <td className="status">
        <span className={`badge ${invoice.status}`}>{texts.status[invoice.status]}</span>
        {isLate(invoice) && <p className="late">{texts.list.late}</p>}
      </td>
      <td className="uploaded">{formatDay(language, invoice.created_at)}</td>
    </tr>
  );
}

/** A value that the invoice does not have. */
function Dash() {
  return <span className="none">—</span>;
}

/** Loads the list, and again every few seconds while an invoice is being read. */
export function useInvoices(api: Api) {
  const [invoices, setInvoices] = useState<InvoiceSummary[]>();
  const [error, setError] = useState<ErrorCode>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      try {
        const found = await api.listInvoices();
        if (!active) {
          return;
        }
        setInvoices(found);
        // A late invoice may never finish, so it does not keep the calls going.
        if (found.some((invoice) => invoice.status === "pending" && !isLate(invoice))) {
          timer = setTimeout(load, REFRESH_TIME);
        }
      } catch (error) {
        if (active) {
          setError(error instanceof ApiError ? error.code : "unavailable");
        }
      }
    }

    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [api, attempt]);

  function retry() {
    setError(undefined);
    setAttempt(attempt + 1);
  }

  return { invoices, error, retry };
}

function isLate({ status, created_at }: InvoiceSummary): boolean {
  return status === "pending" && Date.now() - Date.parse(created_at) > NORMAL_READ_TIME;
}
