import diagram from "../../../../docs/architecture.svg?url";
import { Header } from "../header.tsx";
import { useLanguage } from "../texts/language.tsx";

const REPOSITORY = "https://github.com/Juanpacol/kelvora";

/** What the app solves and how it was built. Anyone can open it, without a login. */
export function How() {
  const { texts } = useLanguage();
  const { how, demo } = texts;
  return (
    <>
      <Header />
      <main className="how">
        <a href="/">{how.back}</a>
        <h2>{how.title}</h2>
        <p className="lead">{how.problem}</p>
        {how.sections.map((section) => (
          <section key={section.title}>
            <h3>{section.title}</h3>
            {section.intro && <p>{section.intro}</p>}
            <ol className={section.flow ? "flow" : undefined}>
              {section.items.map(([name, text]) => (
                <li key={name} className="card">
                  <strong>{name}</strong>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </section>
        ))}
        <section>
          <h3>{how.diagram.title}</h3>
          <a href={diagram} target="_blank" rel="noreferrer">
            <img src={diagram} alt={how.diagram.alt} />
          </a>
        </section>
        <p className="links">
          <a href="?demo">{demo.open}</a>
          <a href={REPOSITORY} target="_blank" rel="noreferrer">
            {how.code}
          </a>
          <a href={`${REPOSITORY}/blob/main/docs/evals.md`} target="_blank" rel="noreferrer">
            {how.numbers}
          </a>
        </p>
      </main>
    </>
  );
}
