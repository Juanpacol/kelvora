import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { type Api, ApiError, type ErrorCode, type InvoiceStatus, type InvoiceSummary } from "../api/api.ts";
import { ErrorMessage } from "../error-message.tsx";
import { FlagBadge } from "../flag-badge.tsx";
import { Loading } from "../loading.tsx";
import { invoiceLink } from "../route.ts";
import { formatDay, formatMoney } from "../texts/format.ts";
import { useLanguage } from "../texts/language.tsx";

const REFRESH_TIME = 5_000;
const NORMAL_READ_TIME = 60 * 60 * 1000;
const FILTERS: (InvoiceStatus | undefined)[] = [undefined, "in_review", "pending", "failed", "approved", "rejected"];

interface Props {
  api: Api;
  status?: InvoiceStatus;
  onFilter: (status?: InvoiceStatus) => void;
}

export function InvoiceList({ api, status, onFilter }: Props) {
  const { texts } = useLanguage();

  return (
    <section aria-labelledby="invoices">
      <h2 id="invoices">{texts.list.title}</h2>
      <fieldset className="filter">
        <legend>{texts.list.filter}</legend>
        <div className="tabs">
          {FILTERS.map((option) => (
            <label key={option ?? "all"}>
              <input type="radio" name="status" checked={option === status} onChange={() => onFilter(option)} />
              <span>{option ? texts.status[option] : texts.list.all}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {/* The key starts again on each filter, so old rows never show under a new one. */}
      <Invoices key={status ?? "all"} api={api} status={status} />
    </section>
  );
}

/** What waits for a decision goes first, and the flagged ones before the rest. */
function priority({ status, flags }: InvoiceSummary): number {
  return status !== "in_review" ? 2 : flags.length > 0 ? 0 : 1;
}

/** How much waits for a decision. Each currency has its own sum. */
function Waiting({ invoices }: { invoices: InvoiceSummary[] }) {
  const { language, texts } = useLanguage();
  const review = invoices.filter((invoice) => invoice.status === "in_review");
  const flagged = review.filter((invoice) => invoice.flags.length > 0);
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

function Invoices({ api, status }: { api: Api; status?: InvoiceStatus }) {
  const { texts } = useLanguage();
  const { invoices, error, retry } = useInvoices(api, status);

  return (
    <>
      {error && <ErrorMessage code={error} onRetry={retry} />}
      {!error && !invoices && <Loading />}
      {invoices?.length === 0 && (
        <p className="empty">
          <FileText size={20} strokeWidth={1.5} aria-hidden />
          {status ? texts.list.noneWithStatus : texts.list.empty}
        </p>
      )}
      {!status && invoices && <Waiting invoices={invoices} />}
      {invoices && invoices.length > 0 && (
        <table>
          <thead>
            <tr>
              <th scope="col">{texts.list.supplier}</th>
              <th scope="col">{texts.list.number}</th>
              <th scope="col">{texts.list.uploaded}</th>
              <th scope="col" className="total">
                {texts.list.total}
              </th>
              <th scope="col">{texts.list.status}</th>
              <th scope="col">{texts.list.flags}</th>
            </tr>
          </thead>
          <tbody>
            {[...invoices].sort((a, b) => priority(a) - priority(b)).map((invoice) => (
              <Row key={invoice.id} invoice={invoice} />
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

function Row({ invoice }: { invoice: InvoiceSummary }) {
  const { language, texts } = useLanguage();
  return (
    <tr>
      <td className="supplier">
        <a href={invoiceLink(invoice.id)}>{invoice.supplier_name ?? invoice.file_name}</a>
      </td>
      <td className="number">{invoice.invoice_number ?? <Dash />}</td>
      <td className="uploaded">{formatDay(language, invoice.created_at)}</td>
      <td className="total">{invoice.total ? formatMoney(language, invoice.total) : <Dash />}</td>
      <td className="status">
        <span className={`badge ${invoice.status}`}>{texts.status[invoice.status]}</span>
        {isLate(invoice) && <p className="late">{texts.list.late}</p>}
      </td>
      <td className="flags">
        {invoice.flags.map((flag, index) => (
          <FlagBadge key={index} type={flag.type} />
        ))}
        {/* Says what each row without flags is waiting for. */}
        {invoice.flags.length === 0 && <span className="none">{texts.list.without[invoice.status]}</span>}
      </td>
    </tr>
  );
}

/** A value that the invoice does not have. */
function Dash() {
  return <span className="none">—</span>;
}

/** Loads the list, and again every few seconds while an invoice is being read. */
export function useInvoices(api: Api, status?: InvoiceStatus) {
  const [invoices, setInvoices] = useState<InvoiceSummary[]>();
  const [error, setError] = useState<ErrorCode>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      try {
        const found = await api.listInvoices(status);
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
  }, [api, status, attempt]);

  function retry() {
    setError(undefined);
    setAttempt(attempt + 1);
  }

  return { invoices, error, retry };
}

function isLate({ status, created_at }: InvoiceSummary): boolean {
  return status === "pending" && Date.now() - Date.parse(created_at) > NORMAL_READ_TIME;
}
