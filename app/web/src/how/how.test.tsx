// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LanguageProvider } from "../texts/language.tsx";
import { How } from "./how.tsx";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

test.each([
  ["en", "How Kelvora was built", "It does not promise to catch all fraud."],
  ["es", "Cómo se construyó Kelvora", "No promete detectar todo el fraude."],
])("the page in %s says what it solves and what it does not", (language, title, limit) => {
  vi.spyOn(navigator, "languages", "get").mockReturnValue([language]);
  render(
    <LanguageProvider>
      <How />
    </LanguageProvider>,
  );
  expect(screen.getByRole("heading", { level: 2, name: title })).toBeTruthy();
  expect(screen.getByText(new RegExp(limit))).toBeTruthy();
  // The invoice steps and the way of working are drawn as flows.
  expect(document.querySelectorAll("ol.flow")).toHaveLength(2);
  expect(screen.getByRole("img").getAttribute("src")).toContain("architecture");
});
