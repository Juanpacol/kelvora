import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/** The address keeps the open invoice, so the back button and shared links work. */
export function invoiceLink(id: string): string {
  return `#/invoices/${id}`;
}

export const LIST_LINK = "#/";

/** The invoice in the address, or nothing for the list. */
export function useOpenInvoice(): string | undefined {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  return /^#\/invoices\/([\w-]+)$/.exec(hash)?.[1];
}

function subscribe(onChange: () => void) {
  // Browsers without view transitions, and people who asked for less movement, change at once.
  const change = () => {
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onChange();
    } else {
      document.startViewTransition(() => flushSync(onChange));
    }
  };
  addEventListener("hashchange", change);
  return () => removeEventListener("hashchange", change);
}
