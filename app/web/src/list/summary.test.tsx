// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type Api, ApiError, type InvoiceSummary } from "../api/api.ts";
import { fakeApi } from "../api/fake.ts";
import { LanguageProvider } from "../texts/language.tsx";
import { Summary } from "./summary.tsx";

beforeEach(() => localStorage.setItem("kelvora-language", "en"));
afterEach(cleanup);

function open(listInvoices: Api["listInvoices"] = fakeApi().listInvoices) {
  render(
    <LanguageProvider>
      <Summary api={{ ...fakeApi(), listInvoices }} />
    </LanguageProvider>,
  );
}

const rows = async () => {
  await screen.findAllByText("To review");
  return [...document.querySelectorAll("dl div")].map((row) => [...row.children].map((cell) => cell.textContent));
};

function approved(count: number): InvoiceSummary[] {
  return Array.from({ length: count }, (_, index) => ({
    id: String(index),
    file_name: "a.pdf",
    created_at: new Date().toISOString(),
    status: "approved",
    flags: [],
  }));
}

test("it counts the invoices of each status", async () => {
  open();
  expect(await rows()).toEqual([
    ["To review", "4"],
    ["Reading", "1"],
    ["Failed", "2"],
    ["Approved", "1"],
    ["Rejected", "1"],
  ]);
});

test.each([
  [99, false],
  [100, true],
])("with %i invoices, it says that it counts only the newest: %s", async (count, limited) => {
  open(async () => approved(count));
  expect((await rows())[3]).toEqual(["Approved", String(count)]);
  expect(screen.queryByText("Only the newest 100 invoices.") !== null).toBe(limited);
});

test("the chart shows every status, or one compared with the total", async () => {
  open();
  await rows();
  const bars = () => [...document.querySelectorAll<HTMLElement>(".bar")];
  expect(bars().map((bar) => bar.style.height)).toEqual(["100%", "25%", "50%", "25%", "25%"]);
  expect(screen.getByText("Total: 9")).toBeTruthy();
  expect(document.querySelectorAll(".other")).toHaveLength(0);

  await userEvent.selectOptions(screen.getByLabelText("Highlight"), "Failed");
  expect(screen.getByText("Failed: 2 of 9 (22%)")).toBeTruthy();
  expect(document.querySelectorAll(".other")).toHaveLength(4);
  expect(bars()[2]!.closest("li")!.className).toBe("");

  await userEvent.selectOptions(screen.getByLabelText("Highlight"), "All");
  expect(screen.getByText("Total: 9")).toBeTruthy();
});

test("without invoices the chart shows zeros", async () => {
  open(async () => []);
  await rows();
  expect(screen.getByText("Total: 0")).toBeTruthy();
  expect(screen.getAllByText("0 of 0 (0%)")).toHaveLength(5);
});

test("after an error the person can try again", async () => {
  open(vi.fn<Api["listInvoices"]>().mockRejectedValueOnce(new ApiError("unavailable")).mockResolvedValue(approved(1)));
  await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect((await rows())[3]).toEqual(["Approved", "1"]);
  expect(screen.queryByText("The summary did not load.")).toBeNull();
});
