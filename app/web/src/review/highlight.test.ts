import { expect, test } from "vitest";
import { find, type Piece, type Target } from "./highlight.ts";

const piece = (text: string, left = 0, top = 0): Piece => ({ text, left, top, width: text.length, height: 1 });
const kinds = (pieces: Piece[], target: Target) => find(pieces, [target]).map(({ box }) => box);

test("an account is found with other spaces and split in two pieces", () => {
  const boxes = kinds([piece("Cuenta ES00 0000", 0), piece("9999", 17)], { kind: "account", value: "ES0000009999" });
  expect(boxes).toEqual([{ left: 7, top: 0, width: 14, height: 1 }]);
});

test("an amount is found in any format, and columns are not joined", () => {
  const total: Target = { kind: "total", value: "123456" };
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

test("an amount without cents is found when the thousands are separated", () => {
  const total: Target = { kind: "total", value: "119000000" };
  expect(kinds([piece("TOTAL (COP) $ 1.190.000")], total)).toHaveLength(1);
  expect(kinds([piece("Ref 1190000")], total)).toEqual([]);
  expect(kinds([piece("$ 1.190.000,50")], total)).toEqual([]);
});

test("a date written with words is found", () => {
  const date: Target = { kind: "date", value: "2026-03-07" };
  for (const text of ["7 March 2026", "March 7, 2026", "7 de marzo de 2026", "07-mar-2026", "7/3/2026"]) {
    expect(kinds([piece(text)], date), text).toHaveLength(1);
  }
  expect(kinds([piece("17 March 2026")], date)).toEqual([]);
});

test("a number written with other punctuation is found, and a longer one is not", () => {
  expect(kinds([piece("N.º FV 0012")], { kind: "number", value: "FV-0012" })).toHaveLength(1);
  expect(kinds([piece("Account 482-915637-21")], { kind: "account", value: "48291563721" })).toHaveLength(1);
  expect(kinds([piece("Tel 77810")], { kind: "number", value: "7781" })).toEqual([]);
});

test("an account on two lines, or written in two parts, is marked in both places", () => {
  const wrapped = [piece("ES00 0000 0000 0000", 5, 0), piece("0000 2222", 5, 1.2)];
  expect(kinds(wrapped, { kind: "account", value: "ES00 0000 0000 0000 0000 2222" })).toHaveLength(2);
  const parts = [piece("routing 021948573, account 6630281947")];
  expect(kinds(parts, { kind: "account", value: "021948573 6630281947" })).toHaveLength(2);
});

test("a date with the day written in words is found, and only that day", () => {
  const date: Target = { kind: "date", value: "2026-06-11" };
  for (const text of ["Issued the eleventh of June 2026", "June eleventh, 2026", "once de junio de 2026"]) {
    expect(kinds([piece(text)], date), text).toHaveLength(1);
  }
  const first: Target = { kind: "date", value: "2026-06-01" };
  expect(kinds([piece("the twenty-first of June 2026")], first)).toEqual([]);
  expect(kinds([piece("treinta y uno de junio de 2026")], first)).toEqual([]);
});

test("a whole amount without separators is found only next to its currency", () => {
  const total: Target = { kind: "total", value: "54000" };
  for (const text of ["Total $ 540", "540 EUR", "COP 540"]) {
    expect(kinds([piece(text)], total), text).toHaveLength(1);
  }
  expect(kinds([piece("Ref 540")], total)).toEqual([]);
});

test("another date of the page tells the day from the month", () => {
  const date: Target = { kind: "date", value: "2026-03-05" };
  const both = [piece("03/05/2026", 5, 0), piece("05/03/2026", 5, 3)];
  expect(kinds(both, date)).toEqual([]);
  expect(kinds([...both, piece("Due 03/25/2026", 5, 6)], date)).toMatchObject([{ top: 0 }]);
  expect(kinds([...both, piece("Vence 25/03/2026", 5, 6)], date)).toMatchObject([{ top: 3 }]);
});
