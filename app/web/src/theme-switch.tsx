import { Moon, Sun } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { useLanguage } from "./texts/language.tsx";

const SAVED = "kelvora-theme";
/** White, unless the person chooses dark. */
export function ThemeSwitch() {
  const { texts } = useLanguage();
  const [theme, setTheme] = useState(() => (localStorage.getItem(SAVED) === "dark" ? "dark" : "light"));
  const other = theme === "dark" ? "light" : "dark";
  const Icon = other === "dark" ? Moon : Sun;

  // Before the first paint, so the wrong theme does not flash.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function choose() {
    localStorage.setItem(SAVED, other);
    setTheme(other);
  }

  return (
    <button type="button" className="icon" aria-label={texts.theme[other]} title={texts.theme[other]} onClick={choose}>
      <Icon size={18} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
