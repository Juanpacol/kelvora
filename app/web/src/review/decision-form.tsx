import { type FormEvent, useState } from "react";
import type { Api, Outcome } from "../api/api.ts";
import { useLanguage } from "../texts/language.tsx";
import { type FormProps, useSend } from "./send.ts";

// The API has the same limit.
const MAX_NOTE = 1000;

export function DecisionForm({ api, newAccount, ...props }: FormProps & { api: Api; newAccount: boolean }) {
  const { id, seen } = props;
  const { texts } = useLanguage();
  const [outcome, setOutcome] = useState<Outcome>();
  const [note, setNote] = useState("");
  const [how, setHow] = useState("");
  const { send, sending, error } = useSend(props);

  /** A new account is paid only after someone checked it outside the invoice. */
  const confirms = (outcome: Outcome) => newAccount && outcome === "approved";

  async function decide(event: FormEvent, outcome: Outcome) {
    event.preventDefault();
    // The API has no field for the check of the account, so it goes in the note.
    const whole = confirms(outcome) ? [texts.verify.saved(how.trim()), note.trim()].filter(Boolean).join(" ") : note;
    // If the invoice was outdated, the analyst decides again. The note stays.
    if (await send(() => api.decideInvoice(id, { outcome, seen, note: whole }))) {
      setOutcome(undefined);
    }
  }

  if (!outcome) {
    return (
      <div className="actions">
        <button type="button" className="main" onClick={() => setOutcome("approved")}>
          {texts.decision.approve}
        </button>
        <button type="button" className="danger" onClick={() => setOutcome("rejected")}>
          {texts.decision.reject}
        </button>
      </div>
    );
  }

  return (
    <form className="notice" onSubmit={(event) => decide(event, outcome)}>
      <p>{texts.decision.confirm[outcome]}</p>
      {confirms(outcome) && (
        <>
          <label className="check">
            <input type="checkbox" required />
            {texts.verify.confirm}
          </label>
          <label>
            {texts.verify.how}
            <input type="text" required pattern=".*\S.*" maxLength={200} value={how} onChange={(event) => setHow(event.target.value)} />
          </label>
        </>
      )}
      <label>
        {texts.decision.note}
        <textarea autoFocus rows={3} maxLength={confirms(outcome) ? MAX_NOTE - texts.verify.saved(how).length - 1 : MAX_NOTE} value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      {error && <p role="alert">{texts.error[error]}</p>}
      <div className="actions">
        <button type="submit" className={outcome === "approved" ? "main" : "danger final"} disabled={sending}>
          {texts.decision.yes[outcome]}
        </button>
        <button type="button" disabled={sending} onClick={() => setOutcome(undefined)}>
          {texts.cancel}
        </button>
      </div>
    </form>
  );
}
