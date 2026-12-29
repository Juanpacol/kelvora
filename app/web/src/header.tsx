import { LanguageSwitch, useLanguage } from "./texts/language.tsx";
import { ThemeSwitch } from "./theme-switch.tsx";

export function Header({ onLogOut }: { onLogOut?: () => void }) {
  const { texts } = useLanguage();
  return (
    <header>
      <h1>Kelvora</h1>
      <div className="options">
        <LanguageSwitch />
        <ThemeSwitch />
        {onLogOut && (
          <button type="button" onClick={onLogOut}>
            {texts.login.logOut}
          </button>
        )}
      </div>
    </header>
  );
}
