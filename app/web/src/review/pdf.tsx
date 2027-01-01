import { FileText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../texts/language.tsx";
import { find, type Kind, type Piece, type Target } from "./highlight.ts";

/**
 * The PDF, with what caused the flags marked on it. The viewer of the browser cannot mark,
 * so it shows the PDF only while the pages are drawn, or when there is nothing to mark.
 */
export function Pdf({ url, targets }: { url?: string | null; targets: Target[] }) {
  const { texts } = useLanguage();
  // Keeps the first link, because a new one would load the same PDF again.
  const [first] = useState(url);
  const [marked, setMarked] = useState<Kind[] | "failed">();
  const pages = useRef<HTMLDivElement>(null);
  const wanted = JSON.stringify(targets);

  useEffect(() => {
    let active = true;
    setMarked(undefined);
    const looked: Target[] = JSON.parse(wanted);
    if (first && looked.length > 0) {
      draw(first, looked).then(
        ({ drawn, kinds }) => {
          if (active) {
            pages.current?.replaceChildren(...drawn);
            setMarked(kinds);
          }
        },
        // The viewer of the browser still shows the PDF.
        () => active && setMarked("failed"),
      );
    }
    return () => {
      active = false;
    };
  }, [first, wanted]);

  if (!first) {
    return (
      <p className="empty">
        <FileText size={20} strokeWidth={1.5} aria-hidden />
        {texts.review.noPdf}
      </p>
    );
  }
  const shown = Array.isArray(marked) && marked.length > 0;
  return (
    <div className="pdf">
      {marked && (
        <p className="pdf-note">
          {marked === "failed"
            ? texts.review.markFailed
            : shown
              ? `${texts.review.marked} ${marked.map((kind) => texts.review.mark[kind]).join(", ")}.`
              : texts.review.notMarked}{" "}
          <a href={first} target="_blank" rel="noreferrer">
            {texts.review.openPdf}
          </a>
        </p>
      )}
      <div ref={pages} className="pages" role="img" aria-label={texts.review.pdf} hidden={!shown} />
      {/* Hides the page thumbnails, so the page is larger. */}
      {!shown && <iframe src={`${first}#navpanes=0&view=FitH`} title={texts.review.pdf} />}
    </div>
  );
}

/** Loads the PDF library only here, because only a flagged invoice needs it. */
async function draw(url: string, targets: Target[]) {
  // The viewer keeps an answer without CORS headers, so this one does not come from the cache.
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("no PDF");
  }
  const data = await response.arrayBuffer();
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const loading = pdfjs.getDocument({ data });
  try {
    const document_ = await loading.promise;
    const drawn: HTMLElement[] = [];
    const ruler = document.createElement("canvas").getContext("2d")!;
    ruler.font = "100px sans-serif";
    const measure = (text: string) => ruler.measureText(text).width;
    const kinds = new Set<Kind>();
    for (let number = 1; number <= document_.numPages; number++) {
      const page = await document_.getPage(number);
      const viewport = page.getViewport({ scale: 2 });
      const { items } = await page.getTextContent();
      const pieces: Piece[] = items.flatMap((item) => {
        if (!("str" in item) || !item.str.trim()) {
          return [];
        }
        const [left, bottom] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
        const height = item.height * viewport.scale;
        return [{ text: item.str, left: left!, top: bottom! - height, width: item.width * viewport.scale, height }];
      });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      const sheet = document.createElement("div");
      sheet.append(canvas);
      for (const { kind, box } of find(pieces, targets, measure)) {
        kinds.add(kind);
        const mark = document.createElement("span");
        mark.style.left = `${(box.left / viewport.width) * 100}%`;
        mark.style.top = `${(box.top / viewport.height) * 100}%`;
        mark.style.width = `${(box.width / viewport.width) * 100}%`;
        mark.style.height = `${(box.height / viewport.height) * 100}%`;
        sheet.append(mark);
      }
      drawn.push(sheet);
    }
    return { drawn, kinds: [...kinds] };
  } finally {
    await loading.destroy();
  }
}
