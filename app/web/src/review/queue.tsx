import { useEffect, useState } from "react";
import type { Api } from "../api/api.ts";
import { invoiceLink } from "../route.ts";
import { useLanguage } from "../texts/language.tsx";

/** Where this invoice is among the flagged ones to review, and the way to the next. */
export function Queue({ api, id }: { api: Api; id: string }) {
  const { texts } = useLanguage();
  const [flagged, setFlagged] = useState<string[]>([]);

  // Without the list there is only no way to the next one, so errors are ignored.
  useEffect(() => {
    let active = true;
    api.listInvoices().then(
      (found) =>
        active && setFlagged(found.filter((invoice) => invoice.status === "in_review" && invoice.flags.length > 0).map((invoice) => invoice.id)),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [api, id]);

  const at = flagged.indexOf(id);
  const next = flagged[at + 1] ?? flagged.find((other) => other !== id);
  return (
    <p className="queue">
      {at >= 0 && <span>{texts.position(at + 1, flagged.length)}</span>}
      {next && <a href={invoiceLink(next)}>{texts.next}</a>}
    </p>
  );
}
