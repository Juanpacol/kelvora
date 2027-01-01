import { useState } from "react";
import type { Api } from "./api/api.ts";
import { Header } from "./header.tsx";
import { InvoiceList, type View } from "./list/invoice-list.tsx";
import { Review } from "./review/review.tsx";
import { useOpenInvoice } from "./route.ts";
import { useLanguage } from "./texts/language.tsx";
import { Upload } from "./upload/upload.tsx";

/** Without `onLogOut` there is no login. The demo has no upload, because nothing would read the file. */
export function App({ api, onLogOut, demo = false }: { api: Api; onLogOut?: () => void; demo?: boolean }) {
  const { texts } = useLanguage();
  const openInvoice = useOpenInvoice();
  const [uploads, setUploads] = useState(0);
  // It lives here, so the filter is the same after reviewing an invoice.
  const [view, setView] = useState<View>();

  function showUploaded() {
    setView("all");
    setUploads((count) => count + 1);
  }

  return (
    <>
      <Header onLogOut={onLogOut} />
      <main>
        {demo && (
          <p className="demo-notice" role="note">
            {texts.demo.notice} <a href="?how">{texts.how.link}</a> · <a href="/">{texts.demo.exit}</a>
          </p>
        )}
        {openInvoice ? (
          <Review key={openInvoice} api={api} id={openInvoice} />
        ) : (
          <>
            <About />
            {!demo && <Upload api={api} onUploaded={showUploaded} />}
            {/* The key loads the list again after an upload. */}
            <InvoiceList key={uploads} api={api} view={view} onView={setView} />
          </>
        )}
      </main>
    </>
  );
}

function About() {
  const { texts } = useLanguage();
  return (
    <section className="hero" aria-labelledby="about">
      <h2 id="about">{texts.about.title}</h2>
      <p>{texts.about.purpose}</p>
    </section>
  );
}
