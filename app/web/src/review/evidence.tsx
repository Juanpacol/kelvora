import { useEffect, useState } from "react";
import type { Api, Flag, InvoiceData } from "../api/api.ts";
import { formatDate, formatMoney } from "../texts/format.ts";
import { useLanguage } from "../texts/language.tsx";

/** The two values that raised a flag, side by side. */
export function Evidence({ api, flag, data }: { api: Api; flag: Flag; data: InvoiceData }) {
  const { language, texts } = useLanguage();
  switch (flag.type) {
    case "bank_account_change":
      return (
        <dl className="compare">
          <Side label={texts.evidence.previous}>
            <span className="code">{flag.previous_account}</span>
          </Side>
          <Side label={texts.evidence.current}>
            <span className="code">
              {data.bank_account ? <Differences value={data.bank_account} against={flag.previous_account} /> : texts.review.noAccount}
            </span>
          </Side>
        </dl>
      );
    case "unusual_amount": {
      const times = data.total.minor_units / flag.median.minor_units;
      return (
        <dl className="compare">
          <Side label={texts.evidence.typical}>{formatMoney(language, flag.median)}</Side>
          <Side label={texts.evidence.current}>
            <mark>{formatMoney(language, data.total)}</mark>{" "}
            {texts.evidence.times(new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(times))}
          </Side>
        </dl>
      );
    }
    case "duplicate":
      return <Duplicate api={api} id={flag.matching_invoice_id} data={data} />;
  }
}

/** Shows nothing if the other invoice does not load, because the flag has a link to it. */
function Duplicate({ api, id, data }: { api: Api; id: string; data: InvoiceData }) {
  const { language, texts } = useLanguage();
  const [other, setOther] = useState<InvoiceData>();

  useEffect(() => {
    let active = true;
    api.getInvoice(id).then(
      (found) => active && setOther(found.data ?? undefined),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [api, id]);

  if (!other) {
    return null;
  }
  const summary = ({ invoice_number, issue_date, total }: InvoiceData) =>
    [invoice_number, formatDate(language, issue_date), formatMoney(language, total)].join(" · ");
  return (
    <dl className="compare">
      <Side label={texts.evidence.other}>{summary(other)}</Side>
      <Side label={texts.evidence.current}>{summary(data)}</Side>
    </dl>
  );
}

function Side({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Marks the characters that are not the same in the same place. */
function Differences({ value, against }: { value: string; against: string }) {
  return [...value].map((character, index) =>
    character === against[index] ? character : <mark key={index}>{character}</mark>,
  );
}
