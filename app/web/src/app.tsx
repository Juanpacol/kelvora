import { useState } from "react";
import type { Api, InvoiceStatus } from "./api/api.ts";
import { Header } from "./header.tsx";
import { InvoiceList } from "./list/invoice-list.tsx";
import { Summary } from "./list/summary.tsx";
import { Review } from "./review/review.tsx";
import { useOpenInvoice } from "./route.ts";
import { useLanguage } from "./texts/language.tsx";
import { Upload } from "./upload/upload.tsx";

/** Without `onLogOut` there is no login. */
export function App({ api, onLogOut }: { api: Api; onLogOut?: () => void }) {
  const openInvoice = useOpenInvoice();
  const [uploads, setUploads] = useState(0);
  // It lives here, so the filter is the same after reviewing an invoice.
  const [status, setStatus] = useState<InvoiceStatus>();

  function showUploaded() {
    setStatus(undefined);
    setUploads((count) => count + 1);
  }

  return (
    <>
      <Header onLogOut={onLogOut} />
      <main>
        {openInvoice ? (
          <Review key={openInvoice} api={api} id={openInvoice} />
        ) : (
          <>
            <div className="intro">
              <Upload api={api} onUploaded={showUploaded} />
              <About />
            </div>
            {/* The keys load both again after an upload. */}
            <Summary key={`summary-${uploads}`} api={api} />
            <InvoiceList key={`list-${uploads}`} api={api} status={status} onFilter={setStatus} />
          </>
        )}
      </main>
    </>
  );
}

function About() {
  const { texts } = useLanguage();
  return (
    <section className="card about" aria-labelledby="about">
      <h2 id="about">{texts.about.title}</h2>
      <p>{texts.about.purpose}</p>
    </section>
  );
}
