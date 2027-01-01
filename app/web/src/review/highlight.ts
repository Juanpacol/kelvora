import type { Flag, InvoiceData } from "../api/api.ts";

export type Kind = "account" | "number" | "total" | "date";

export interface Target {
  kind: Kind;
  /** For the total, the digits of the minor units and how many are decimals. For the date, YYYY-MM-DD. */
  value: string;
  decimals?: number;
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
  const add = (kind: Kind, value: string | null | undefined, decimals?: number) => value && found.set(kind, { kind, value, decimals });
  const total = () => {
    const decimals = new Intl.NumberFormat("en", { style: "currency", currency: data.total.currency }).resolvedOptions();
    add("total", String(data.total.minor_units), decimals.maximumFractionDigits);
  };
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
  return lines(pieces).flatMap((line) => {
    // The line without spaces, and the place of each of its characters.
    let text = "";
    const places: { piece: Piece; at: number }[] = [];
    const starts = new Set<number>();
    for (const piece of line) {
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
    return wanted.flatMap((target) =>
      ranges(text, starts, target).map(([from, to]) => ({ kind: target.kind, box: box(places.slice(from, to), measure) })),
    );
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

/** `starts` are the places after a space or a new piece, so two columns are not read as one amount. */
function ranges(text: string, starts: Set<number>, { kind, value, decimals }: Target): [number, number][] {
  if (kind === "total") {
    const found: [number, number][] = [];
    const words = [...starts, text.length].sort((a, b) => a - b);
    for (let index = 0; index + 1 < words.length; index++) {
      const word = text.slice(words[index], words[index + 1]);
      for (const match of word.matchAll(/\d+(?:[.,']\d+)*/g)) {
        const cents = !decimals || new RegExp(`[.,]\\d{${decimals}}$`).test(match[0]);
        if (cents && match[0].replace(/\D/g, "") === value) {
          const from = words[index]! + match.index;
          found.push([from, from + match[0].length]);
        }
      }
    }
    return found;
  }
  const [year, month, day] = value.split("-");
  const written =
    kind === "date"
      ? [value, ...["/", "-", "."].flatMap((mark) => [[day, month, year].join(mark), [month, day, year].join(mark)])]
      : [value.replace(/\s/g, "").toUpperCase()];
  const found: [number, number][] = [];
  for (const wanted of new Set(written)) {
    for (let from = text.indexOf(wanted); from >= 0; from = text.indexOf(wanted, from + 1)) {
      found.push([from, from + wanted.length]);
    }
  }
  return found;
}

/** The place inside a piece is estimated with another font, which is close enough for a mark. */
function box(places: { piece: Piece; at: number }[], measure: Measure): Box {
  const first = places[0]!;
  const last = places.at(-1)!;
  const edge = ({ piece }: { piece: Piece }, at: number) => piece.left + (piece.width * measure(piece.text.slice(0, at))) / measure(piece.text);
  const left = edge(first, first.at);
  return { left, top: first.piece.top, width: edge(last, last.at + 1) - left, height: first.piece.height };
}
