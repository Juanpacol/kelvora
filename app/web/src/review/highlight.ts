import type { Flag, InvoiceData } from "../api/api.ts";

export type Kind = "account" | "number" | "total" | "date";

export interface Target {
  kind: Kind;
  /** For the total, the digits of the amount in hundredths. For the date, YYYY-MM-DD. */
  value: string;
}

/** A piece of text of a page, with its place from the left and the top of the page. */
export interface Piece {
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

export type Box = Omit<Piece, "text">;

/** The width of a text in any font, to place a mark inside a piece. */
export type Measure = (text: string) => number;

/** The values of the invoice that caused its flags. */
export function targets(flags: Flag[], data: InvoiceData): Target[] {
  const found = new Map<Kind, Target>();
  const add = (kind: Kind, value: string | null | undefined) => value && found.set(kind, { kind, value });
  const total = () => add("total", String(data.total.minor_units));
  for (const flag of flags) {
    if (flag.type === "bank_account_change") {
      add("account", data.bank_account);
    } else if (flag.type === "unusual_amount") {
      total();
    } else if (flag.reason === "same_number") {
      add("number", data.invoice_number);
    } else {
      total();
      add("date", data.issue_date);
    }
  }
  return [...found.values()];
}

/** Where each value is written on the page. A scanned page has no pieces, so nothing is found. */
export function find(pieces: Piece[], wanted: Target[], measure: Measure = (text) => text.length): { kind: Kind; box: Box }[] {
  const across = lines(pieces);
  const written = across.map((line) => line.map((piece) => piece.text).join("")).join("\n");
  return wanted.flatMap((target) => {
    const forms = target.kind === "date" ? dates(target.value, written.replace(/[^\S\n]/g, "").toUpperCase()) : [];
    let found = search(across, target, forms, measure);
    if (found.length === 0 && target.kind === "account") {
      // A long account can continue below, or be a routing and an account number written apart.
      found = search(columns(pieces), target, forms, measure);
      if (found.length === 0) {
        const parts = target.value.split(/\s+/).filter((part) => part.length >= 6);
        found = parts.flatMap((part) => search(across, { kind: "account", value: part }, forms, measure));
      }
    }
    return found.map((box) => ({ kind: target.kind, box }));
  });
}

/** The marks of one value in groups of pieces that are read one after another. */
function search(groups: Piece[][], target: Target, forms: string[], measure: Measure): Box[] {
  return groups.flatMap((group) => {
    // The text without spaces, and the place of each of its characters.
    let text = "";
    const places: { piece: Piece; at: number }[] = [];
    const starts = new Set<number>();
    for (const piece of group) {
      starts.add(text.length);
      for (let at = 0; at < piece.text.length; at++) {
        const character = piece.text[at]!;
        if (/\s/.test(character)) {
          starts.add(text.length);
        } else {
          text += character.toUpperCase();
          places.push({ piece, at });
        }
      }
    }
    starts.add(text.length);
    return ranges(text, starts, target, forms).flatMap(([from, to]) => boxes(places.slice(from, to), measure));
  });
}

function lines(pieces: Piece[]): Piece[][] {
  const found: Piece[][] = [];
  for (const piece of [...pieces].sort((a, b) => a.top - b.top)) {
    const line = found.at(-1);
    if (line && Math.abs(line[0]!.top - piece.top) < piece.height / 2) {
      line.push(piece);
    } else {
      found.push([piece]);
    }
  }
  return found.map((line) => line.sort((a, b) => a.left - b.left));
}

/** Pieces with the same left edge, one under another, as a value that does not fit on one line. */
function columns(pieces: Piece[]): Piece[][] {
  const found: Piece[][] = [];
  for (const piece of [...pieces].sort((a, b) => a.top - b.top)) {
    const column = found.find((group) => {
      const last = group.at(-1)!;
      return Math.abs(last.left - piece.left) < 2 && piece.top > last.top && piece.top - last.top < 2 * piece.height;
    });
    if (column) {
      column.push(piece);
    } else {
      found.push([piece]);
    }
  }
  return found.filter((group) => group.length > 1);
}

/** `starts` are the places after a space or a new piece, so two columns are not read as one value. */
function ranges(text: string, starts: Set<number>, { kind, value }: Target, forms: string[]): [number, number][] {
  if (kind === "total") {
    const found: [number, number][] = [];
    const words = [...starts].sort((a, b) => a - b);
    for (let index = 0; index + 1 < words.length; index++) {
      const word = text.slice(words[index], words[index + 1]);
      for (const match of word.matchAll(/\d+(?:[.,']\d+)*/g)) {
        const from = words[index]! + match.index;
        const to = from + match[0].length;
        // A whole number without separators, as in $540, is an amount only next to its currency.
        const whole = `${match[0]}00` === value && (CURRENCY_BEFORE.test(text.slice(0, from)) || CURRENCY_AFTER.test(text.slice(to)));
        if (whole || isAmount(match[0], value)) {
          found.push([from, to]);
        }
      }
    }
    return found;
  }
  // Accounts and numbers are compared by their letters and digits only, as the rules do.
  const ignored = kind === "date" ? /(?!)/ : /[^\p{L}\p{N}]/u;
  let clean = "";
  const at: number[] = [];
  for (let index = 0; index < text.length; index++) {
    if (!ignored.test(text[index]!)) {
      clean += text[index];
      at.push(index);
    }
  }
  const written = kind === "date" ? forms : [value.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "")];
  const digit = /\d/;
  const found: [number, number][] = [];
  for (const wanted of new Set(written)) {
    for (let index = clean.indexOf(wanted); wanted && index >= 0; index = clean.indexOf(wanted, index + 1)) {
      const from = at[index]!;
      const to = at[index + wanted.length - 1]! + 1;
      // Not a part of a longer number.
      const cutBefore = !starts.has(from) && digit.test(wanted[0]!) && digit.test(text[from - 1] ?? "");
      const cutAfter = !starts.has(to) && digit.test(wanted.at(-1)!) && digit.test(text[to] ?? "");
      // "first" is not the date of "twenty-first".
      const partOfDay = kind === "date" && /(TWENTY|THIRTY|TREINTAY)-?$/.test(text.slice(0, from));
      if (!cutBefore && !cutAfter && !partOfDay) {
        found.push([from, to]);
      }
    }
  }
  return found;
}

/** With cents, or without them when there are none and the thousands are separated, as in 1.190.000. */
function isAmount(written: string, hundredths: string): boolean {
  if (/[.,]\d{2}$/.test(written)) {
    return written.replace(/\D/g, "") === hundredths;
  }
  return /^\d{1,3}([.,'])\d{3}(\1\d{3})*$/.test(written) && `${written.replace(/\D/g, "")}00` === hundredths;
}

const CURRENCY_BEFORE = /([$€£]|COP|USD|EUR|GBP)$/;
const CURRENCY_AFTER = /^([€£]|COP|USD|EUR|GBP)/;

const ORDINALS = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth".split(" ");
const NUMEROS = "uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve treinta".split(" ");

/** The day written with words, in English and Spanish. */
function dayWords(day: number): string[] {
  const english =
    day <= 20
      ? ORDINALS[day - 1]!
      : day === 30
        ? "thirtieth"
        : `${day < 30 ? "twenty" : "thirty"}-${ORDINALS[(day % 10) - 1]}`;
  const spanish = day === 1 ? ["uno", "primero"] : [day === 31 ? "treinta y uno" : NUMEROS[day - 1]!];
  return [english, english.replace("-", " "), ...spanish];
}

/**
 * The ways to write a date in Spanish and English, without spaces. `page` tells whether 03/05
 * is a day and a month or a month and a day: another date of the page with a number over 12.
 */
function dates(value: string, page: string): string[] {
  const [year, month, day] = value.split("-");
  const found = [value, `${year}/${month}/${day}`];
  const dayFirst: string[] = [];
  const monthFirst: string[] = [];
  for (const mark of ["/", "-", "."]) {
    for (const [d, m] of [
      [day, month],
      [String(Number(day)), String(Number(month))],
    ]) {
      dayFirst.push([d, m, year].join(mark));
      monthFirst.push([m, d, year].join(mark));
    }
  }
  const others = [...page.matchAll(/(?<!\d)(\d{1,2})([/.-])(\d{1,2})\2\d{4}/g)];
  const startsWithDay = others.some((match) => Number(match[1]) > 12);
  const startsWithMonth = others.some((match) => Number(match[3]) > 12);
  const written = (forms: string[]) => forms.some((form) => page.includes(form));
  if (startsWithDay !== startsWithMonth) {
    found.push(...(startsWithDay ? dayFirst : monthFirst));
  } else if (day === month || !written(dayFirst) || !written(monthFirst)) {
    // With both on the page and nothing to tell them apart, neither is marked.
    found.push(...dayFirst, ...monthFirst);
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return found;
  }
  for (const word of dayWords(Number(day))) {
    const english = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(date);
    const spanish = new Intl.DateTimeFormat("es", { month: "long", timeZone: "UTC" }).format(date);
    found.push(`${word} of ${english} ${year}`, `${word} ${english} ${year}`, `${english} ${word}, ${year}`, `${word} de ${spanish} de ${year}`);
  }
  for (const locale of ["en-GB", "en-US", "es"]) {
    for (const name of ["long", "short"] as const) {
      for (const digits of ["numeric", "2-digit"] as const) {
        const options = { day: digits, month: name, year: "numeric", timeZone: "UTC" } as const;
        found.push(new Intl.DateTimeFormat(locale, options).format(date));
      }
      const short = new Intl.DateTimeFormat(locale, { month: name, timeZone: "UTC" }).format(date);
      found.push(`${day}-${short}-${year}`);
    }
  }
  return found.map((text) => text.replace(/\s/g, "").toUpperCase());
}

/** One mark for each line that the value is on. */
function boxes(places: { piece: Piece; at: number }[], measure: Measure): Box[] {
  const found: { piece: Piece; at: number }[][] = [];
  for (const place of places) {
    const line = found.at(-1);
    if (line && Math.abs(line[0]!.piece.top - place.piece.top) < place.piece.height / 2) {
      line.push(place);
    } else {
      found.push([place]);
    }
  }
  return found.map((line) => box(line, measure));
}

/** The place inside a piece is estimated with another font, which is close enough for a mark. */
function box(places: { piece: Piece; at: number }[], measure: Measure): Box {
  const first = places[0]!;
  const last = places.at(-1)!;
  const edge = ({ piece }: { piece: Piece }, at: number) => piece.left + (piece.width * measure(piece.text.slice(0, at))) / measure(piece.text);
  const left = edge(first, first.at);
  return { left, top: first.piece.top, width: edge(last, last.at + 1) - left, height: first.piece.height };
}
