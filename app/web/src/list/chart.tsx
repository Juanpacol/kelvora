import { useState } from "react";
import type { InvoiceStatus } from "../api/api.ts";
import { formatPercent } from "../texts/format.ts";
import { useLanguage } from "../texts/language.tsx";

export interface StatusCount {
  status: InvoiceStatus;
  count: number;
}

/** Bars of how many invoices have each status. A chosen status stands out and the others stay to compare. */
export function Chart({ counts }: { counts: StatusCount[] }) {
  const { language, texts } = useLanguage();
  const [chosen, setChosen] = useState<InvoiceStatus>();
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  const highest = Math.max(1, ...counts.map(({ count }) => count));
  const share = (count: number) => texts.chart.share(count, total, formatPercent(language, total && count / total));
  const selected = counts.find(({ status }) => status === chosen);

  return (
    <section className="card chart" aria-labelledby="chart">
      <div className="chart-head">
        <h2 id="chart">{texts.chart.title}</h2>
        <label>
          {texts.chart.filter}{" "}
          <select value={chosen ?? ""} onChange={(event) => setChosen(counts.find(({ status }) => status === event.target.value)?.status)}>
            <option value="">{texts.list.all}</option>
            {counts.map(({ status }) => (
              <option key={status} value={status}>
                {texts.status[status]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="chart-total" aria-live="polite">
        {selected ? `${texts.status[selected.status]}: ${share(selected.count)}` : texts.chart.total(total)}
      </p>
      <ul className="bars">
        {counts.map(({ status, count }) => (
          <li key={status} className={chosen && chosen !== status ? "other" : undefined}>
            <div className="plot">
              <span className="value">{count}</span>
              <div className="bar" style={{ height: `${(count / highest) * 100}%` }} />
            </div>
            <span className="name">{texts.status[status]}</span>
            <span className="tip">{share(count)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
