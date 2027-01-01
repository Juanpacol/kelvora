import { ShieldCheck } from "lucide-react";
import type { User, UserManager } from "oidc-client-ts";
import { type ReactNode, useEffect, useState } from "react";
import { AuthProvider, useAuth } from "react-oidc-context";
import { Header } from "../header.tsx";
import { Loading } from "../loading.tsx";
import { useLanguage } from "../texts/language.tsx";

/** Shows the app only to a person who logged in. */
export function Login({ manager, children }: { manager: UserManager; children: ReactNode }) {
  return (
    <AuthProvider userManager={manager} onSigninCallback={openSamePage}>
      <Gate>{children}</Gate>
    </AuthProvider>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const { language, texts } = useLanguage();
  const { error, isLoading, signinRedirect, user } = useAuth();
  const [wasIn, setWasIn] = useState(false);

  useEffect(() => {
    if (user) {
      setWasIn(true);
    }
  }, [user]);

  // An old token is fine here, because the next call to the API renews it.
  if (user) {
    return children;
  }

  const logIn = () => signinRedirect({ state: location.hash, extraQueryParams: { lang: language } });

  return (
    <>
      <Header />
      <main>
        {isLoading ? (
          <Loading />
        ) : (
          <section className="card login">
            <span className="seal">
              <ShieldCheck size={36} strokeWidth={1.5} aria-hidden />
            </span>
            <h2>{texts.login.title}</h2>
            {error ? <p role="alert">{texts.login.failed}</p> : <p>{wasIn ? texts.login.ended : texts.login.intro}</p>}
            <button type="button" className="main" onClick={logIn}>
              {texts.login.button}
            </button>
            <p className="public-links">
              <a href="?demo">{texts.demo.open}</a>
              <a href="?how">{texts.how.link}</a>
            </p>
            <small>{texts.about.purpose}</small>
          </section>
        )}
      </main>
    </>
  );
}

/** Removes the code of Cognito from the address and opens the page from before the login. */
function openSamePage(user: User | undefined) {
  const hash = typeof user?.state === "string" ? user.state : "";
  history.replaceState(null, "", `/${hash}`);
}
