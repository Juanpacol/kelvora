import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { en } from "./en.ts";
import { es } from "./es.ts";
import type { Texts } from "./texts.ts";

export type Language = "en" | "es";

const TEXTS: Record<Language, Texts> = { en, es };
const NAMES: Record<Language, string> = { es: "Español", en: "English" };
const SAVED = "kelvora-language";

const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void } | null>(null);

/** Starts with the saved language, or with the one of the browser. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(firstLanguage);

  // Screen readers use this to choose the pronunciation.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function choose(language: Language) {
    localStorage.setItem(SAVED, language);
    setLanguage(language);
  }

  return <LanguageContext value={{ language, setLanguage: choose }}>{children}</LanguageContext>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage needs a LanguageProvider");
  }
  return { ...context, texts: TEXTS[context.language] };
}

export function LanguageSwitch() {
  const { language, setLanguage, texts } = useLanguage();
  return (
    <div role="group" aria-label={texts.language} className="segmented">
      {Object.entries(NAMES).map(([code, name]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-label={name}
          aria-pressed={language === code}
          onClick={() => setLanguage(code as Language)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function firstLanguage(): Language {
  const saved = localStorage.getItem(SAVED);
  for (const wanted of [saved, ...navigator.languages]) {
    const code = wanted?.slice(0, 2).toLowerCase();
    if (code === "en" || code === "es") {
      return code;
    }
  }
  return "en";
}
