import "@fontsource-variable/geist-mono/index.css";
import "@fontsource-variable/inter/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { fakeApi } from "./api/fake.ts";
import { httpApi } from "./api/http.ts";
import { App } from "./app.tsx";
import { How } from "./how/how.tsx";
import { Login } from "./login/login.tsx";
import { createManager, createSession, type LoginSettings, logOut } from "./login/session.ts";
import "./styles.css";
import { LanguageProvider } from "./texts/language.tsx";

const env: Record<string, string | undefined> = import.meta.env;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LanguageProvider>{content()}</LanguageProvider>
  </StrictMode>,
);

function content() {
  if (new URLSearchParams(location.search).has("how")) {
    return <How />;
  }
  // A link anyone can open: sample data in the browser, with no call to AWS or to the model.
  if (new URLSearchParams(location.search).has("demo")) {
    return <App api={fakeApi()} demo />;
  }
  const url = env.VITE_API_URL;
  if (!url) {
    return <App api={fakeApi()} />;
  }
  const authority = env.VITE_COGNITO_AUTHORITY;
  const clientId = env.VITE_COGNITO_CLIENT_ID;
  const domain = env.VITE_COGNITO_DOMAIN;
  // The API on a laptop has no login.
  if (!authority || !clientId || !domain) {
    return <App api={httpApi(url)} />;
  }
  const settings: LoginSettings = { authority, clientId, domain };
  const manager = createManager(settings);
  return (
    <Login manager={manager}>
      <App api={httpApi(url, createSession(manager))} onLogOut={() => logOut(manager, settings)} />
    </Login>
  );
}
