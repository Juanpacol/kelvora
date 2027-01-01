import { expect, test } from "vitest";
import { find, type Piece, type Target } from "./highlight.ts";

const piece = (text: string, left = 0, top = 0): Piece => ({ text, left, top, width: text.length, height: 1 });
const kinds = (pieces: Piece[], target: Target) => find(pieces, [target]).map(({ box }) => box);

test("an account is found with other spaces and split in two pieces", () => {
  const boxes = kinds([piece("Cuenta ES00 0000", 0), piece("9999", 17)], { kind: "account", value: "ES0000009999" });
  expect(boxes).toEqual([{ left: 7, top: 0, width: 14, height: 1 }]);
});

test("an amount is found in any format, and columns are not joined", () => {
  const total: Target = { kind: "total", value: "123456", decimals: 2 };
  expect(kinds([piece("Total 1.234,56 €")], total)).toHaveLength(1);
  expect(kinds([piece("$1,234.56")], total)).toHaveLength(1);
  expect(kinds([piece("1", 0), piece("234,56", 9)], total)).toEqual([]);
  expect(kinds([piece("Ref 123456")], total)).toEqual([]);
});

test("a date is found as day first or month first", () => {
  const date: Target = { kind: "date", value: "2026-06-15" };
  expect(kinds([piece("15/06/2026")], date)).toHaveLength(1);
  expect(kinds([piece("06/15/2026", 0, 4)], date)).toHaveLength(1);
});

test("a page without text gives nothing", () => {
  expect(find([], [{ kind: "number", value: "P-1" }])).toEqual([]);
});
