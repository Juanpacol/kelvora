import { useLanguage } from "./texts/language.tsx";

/** Grey rows for the eye, and the text for screen readers. */
export function Loading() {
  const { texts } = useLanguage();
  return (
    <>
      <p role="status" className="hidden">
        {texts.loading}
      </p>
      <div className="skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </>
  );
}
