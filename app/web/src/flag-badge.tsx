import { TriangleAlert } from "lucide-react";
import type { Flag } from "./api/api.ts";
import { useLanguage } from "./texts/language.tsx";

export function FlagBadge({ type }: { type: Flag["type"] }) {
  const { texts } = useLanguage();
  return (
    <span className="flag">
      <TriangleAlert size={14} strokeWidth={1.5} aria-hidden />
      {texts.flag[type]}
    </span>
  );
}
