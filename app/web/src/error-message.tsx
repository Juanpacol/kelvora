import { CircleAlert } from "lucide-react";
import type { ErrorCode } from "./api/api.ts";
import { useLanguage } from "./texts/language.tsx";

export function ErrorMessage({ code, onRetry }: { code: ErrorCode; onRetry: () => void }) {
  const { texts } = useLanguage();
  return (
    <div className="error">
      <CircleAlert size={20} strokeWidth={1.5} aria-hidden />
      <p role="alert">{texts.error[code]}</p>
      <button type="button" onClick={onRetry}>
        {texts.retry}
      </button>
    </div>
  );
}
