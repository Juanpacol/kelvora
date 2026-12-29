import { Moon, Sun } from "lucide-react";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { useLanguage } from "./texts/language.tsx";

const SAVED = "kelvora-theme";
// The browser of the tests does not have matchMedia.
const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)");

/** Follows the system until the person chooses a theme. */
export function ThemeSwitch() {
  const { texts } = useLanguage();
  const [saved, setSaved] = useState(() => localStorage.getItem(SAVED));
  const system = useSyncExternalStore(subscribe, () => (systemDark?.matches ? "dark" : "light"));
  const theme = saved === "dark" || saved === "light" ? saved : system;
  const other = theme === "dark" ? "light" : "dark";
  const Icon = other === "dark" ? Moon : Sun;

  // Before the first paint, so the wrong theme does not flash.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function choose() {
    localStorage.setItem(SAVED, other);
    setSaved(other);
  }

  return (
    <button type="button" className="icon" aria-label={texts.theme[other]} title={texts.theme[other]} onClick={choose}>
      <Icon size={18} strokeWidth={1.5} aria-hidden />
    </button>
  );
}

function subscribe(onChange: () => void) {
  systemDark?.addEventListener("change", onChange);
  return () => systemDark?.removeEventListener("change", onChange);
}
