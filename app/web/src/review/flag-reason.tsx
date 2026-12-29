import type { Flag } from "../api/api.ts";
import { FlagBadge } from "../flag-badge.tsx";
import { invoiceLink } from "../route.ts";
import { formatMoney } from "../texts/format.ts";
import { useLanguage } from "../texts/language.tsx";

/** Says why the invoice has the flag. A flag is a warning, never an accusation. */
export function FlagReason({ flag }: { flag: Flag }) {
  return (
    <>
      <FlagBadge type={flag.type} />
      <p>
        <Reason flag={flag} />
      </p>
    </>
  );
}

function Reason({ flag }: { flag: Flag }) {
  const { language, texts } = useLanguage();
  switch (flag.type) {
    case "duplicate":
      return (
        <>
          {texts.reason[flag.reason]} <a href={invoiceLink(flag.matching_invoice_id)}>{texts.reason.seeOther}</a>
        </>
      );
    case "bank_account_change":
      return texts.reason.previousAccount(flag.previous_account);
    case "unusual_amount":
      return texts.reason.median(formatMoney(language, flag.median));
  }
}
