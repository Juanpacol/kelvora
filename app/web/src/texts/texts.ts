import type { Kind } from "../review/highlight.ts";
import type { DuplicateReason, ErrorCode, FailureReason, Flag, InvoiceData, InvoiceStatus, Outcome } from "../api/api.ts";

/** Every text of the app. A language that misses one does not compile. */
export interface Texts {
  language: string;
  theme: { dark: string; light: string };
  about: { title: string; purpose: string };
  loading: string;
  retry: string;
  cancel: string;
  login: {
    title: string;
    intro: string;
    ended: string;
    failed: string;
    button: string;
    logOut: string;
  };
  /** The public page about what the app solves and how it was built. */
  how: {
    link: string;
    back: string;
    title: string;
    problem: string;
    /** A flow section is drawn as numbered steps joined by arrows. */
    sections: { title: string; intro?: string; flow?: boolean; items: [string, string][] }[];
    diagram: { title: string; alt: string };
    code: string;
    numbers: string;
  };
  /** The public demo, without a login. */
  demo: { open: string; notice: string; exit: string };
  upload: {
    steps: string[];
    title: string;
    choose: string;
    limits: string;
    notPdf: string;
    tooLarge: string;
    preview: string;
    send: string;
    sending: string;
    sent: string;
    failed: string;
  };
  list: {
    title: string;
    filter: string;
    all: string;
    flagged: string;
    why: string;
    newest: (count: number) => string;
    supplier: string;
    number: string;
    total: string;
    status: string;
    flags: string;
    late: string;
    uploaded: string;
    /** Takes the place of the flags when there is none. */
    without: Record<InvoiceStatus, string>;
    empty: string;
    noneWithStatus: string;
  };
  review: {
    openPdf: string;
    marked: string;
    notMarked: string;
    markFailed: string;
    mark: Record<Kind, string>;
    title: string;
    back: string;
    alreadyDecided: string;
    /** Goes before the list of changes. */
    changed: string;
    decided: Record<Outcome, (analyst: string, moment: string) => string>;
    pending: string;
    failure: Record<FailureReason, string>;
    uploadAgain: string;
    flags: string;
    noFlags: string;
    data: string;
    noAccount: string;
    pdf: string;
    noPdf: string;
  };
  field: Record<keyof InvoiceData | "currency", string>;
  /** The values behind a flag, side by side. */
  /** A flag in a few words, for the list. */
  why: Record<DuplicateReason, string> & { account: (end: string) => string; amount: (times: string) => string };
  next: string;
  position: (number: number, total: number) => string;
  /** What the analyst should do about each flag. */
  advice: { title: string } & Record<Flag["type"], string>;
  verify: { confirm: string; how: string; saved: (how: string) => string };
  history: {
    title: string;
    uploaded: string;
    corrected: (analyst: string, fields: string) => string;
    approved: (analyst: string) => string;
    rejected: (analyst: string) => string;
  };
  evidence: { previous: string; current: string; typical: string; other: string; times: (times: string) => string };
  /** Over the list: what waits for the analyst. */
  waiting: (review: number, flagged: number, amounts: string) => string;
  /** Why an invoice has a flag. */
  reason: Record<DuplicateReason, string> & {
    seeOther: string;
    previousAccount: (account: string) => string;
    median: (amount: string) => string;
  };
  correction: {
    edit: string;
    save: string;
    saved: string;
    required: string;
    invalid: Record<"total" | "currency", string>;
    /** What the model read, and who corrected it. */
    mark: (read: string, analyst: string, moment: string) => string;
  };
  decision: {
    approve: string;
    reject: string;
    confirm: Record<Outcome, string>;
    note: string;
    yes: Record<Outcome, string>;
  };
  status: Record<InvoiceStatus, string>;
  flag: Record<Flag["type"], string>;
  error: Record<ErrorCode, string>;
}
