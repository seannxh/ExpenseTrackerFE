import type { NewExpense } from '@/features/expenses/moneyService';

/** One line of a bank or card statement. `amount` keeps the file's own sign. */
export type StatementRow = { date: string; title: string; amount: number };
export type Statement = { rows: StatementRow[]; spendingIsNegative: boolean; unreadable: number };

/** The separator is whichever of , ; or tab splits the first line into the most pieces (ties go to the comma). */
function detectSeparator(firstLine: string): string {
  let best = ',';
  for (const candidate of [';', '\t']) {
    if (firstLine.split(candidate).length > firstLine.split(best).length) best = candidate;
  }
  return best;
}

/** Minimal CSV reader: quotes, doubled quotes, line breaks inside quotes, and , ; or tab as the separator. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const sep = detectSeparator(src.slice(0, src.search(/\r?\n|$/)));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let insideQuotes = false;

  const endCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some(Boolean)) rows.push(row); // skip blank lines
    row = [];
  };

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (insideQuotes) {
      if (c !== '"') {
        cell += c; // anything goes inside quotes, even the separator or a line break
      } else if (src[i + 1] === '"') {
        cell += '"'; // "" is an escaped quote
        i++;
      } else {
        insideQuotes = false; // closing quote
      }
    } else if (c === '"' && !cell.trim()) {
      insideQuotes = true; // opening quote at the start of a cell
      cell = '';
    } else if (c === sep) {
      endCell();
    } else if (c === '\n') {
      endRow();
    } else if (c !== '\r') {
      cell += c;
    }
  }
  endRow();
  return rows;
}

export function parseAmount(s: string | undefined): number | null {
  if (!s) return null;
  // A typographic minus or dash is still a minus, and DR / CR after the number says which way the money went.
  const raw = s.trim().replace(/[\u2212\u2013\u2014]/g, '-');
  if (/\d[a-z]+\d/i.test(raw)) return null; // letters inside the number, like 1e5, aren't an amount
  const debit = /\bDR\.?$/i.test(raw);
  let t = raw.replace(/[^\d.,()+-]/g, '');
  const negative = debit || /^\(.*\)$/.test(t) || t.includes('-');
  t = t.replace(/[()+-]/g, '');
  // A comma followed by exactly two final digits is a decimal comma (1.234,56).
  t = /,\d{2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  if (!/^\d*\.?\d+$/.test(t)) return null;
  return negative ? -Number(t) : Number(t);
}

const pad = (n: number) => String(n).padStart(2, '0');
function parseDay(s: string | undefined, dayFirst: boolean): string | null {
  if (!s) return null;
  let y: number, m: number, d: number;
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  const local = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(s);
  if (iso) [y, m, d] = [+iso[1], +iso[2], +iso[3]];
  else if (local) {
    y = +local[3] + (local[3].length === 2 ? 2000 : 0);
    [m, d] = dayFirst ? [+local[2], +local[1]] : [+local[1], +local[2]];
  } else if (/[a-z]{3}/i.test(s) && !Number.isNaN(Date.parse(s))) {
    const x = new Date(s);
    [y, m, d] = [x.getFullYear(), x.getMonth() + 1, x.getDate()];
  } else return null;
  const real = new Date(y, m - 1, d);
  return real.getMonth() === m - 1 && real.getDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null;
}

const HEAD = {
  date: [/^(transaction|trans\.?|purchase) date$/i, /date/i],
  title: [/^(description|merchant|payee|name)$/i, /description|merchant|payee|details|narrative|name/i, /memo|reference/i],
  amount: [/^amount/i, /^(?!.*balance).*amount/i, /^value$/i],
  debit: [/debit|withdrawal|money out|paid out/i],
  credit: [/credit|deposit|money in|paid in/i],
};
const find = (head: string[], tests: RegExp[]) => {
  for (const re of tests) { const i = head.findIndex((h) => re.test(h)); if (i >= 0) return i; }
  return -1;
};

/** Column positions in the file; -1 means the file has no such column. */
type Columns = { date: number; title: number; amount: number; debit: number; credit: number };

const isHeaderRow = (row: string[]) =>
  find(row, HEAD.date) >= 0 && (find(row, HEAD.amount) >= 0 || find(row, HEAD.debit) >= 0);

/** Reads column positions from a header row. Separate debit/credit columns only count when there's no single amount. */
function columnsFromHeader(header: string[]): Columns {
  const amount = find(header, HEAD.amount);
  const hasAmount = amount >= 0;
  return {
    date: find(header, HEAD.date),
    title: find(header, HEAD.title),
    amount,
    debit: hasAmount ? -1 : find(header, HEAD.debit),
    credit: hasAmount ? -1 : find(header, HEAD.credit),
  };
}

/** No header at all: guess from what the first row looks like. The title is the cell with the most letters. */
function columnsFromFirstRow(row: string[]): Columns {
  const date = row.findIndex((c) => parseDay(c, false) ?? parseDay(c, true));
  const amount = row.findIndex((c, i) => i !== date && parseAmount(c) !== null && /\d[.,]\d{2}\)?$/.test(c));
  const letters = row.map((c, i) => (i === date || i === amount ? 0 : c.replace(/[^a-z]/gi, '').length));
  return { date, amount, title: letters.indexOf(Math.max(...letters)), debit: -1, credit: -1 };
}

/** Finds the columns, whatever the bank calls them. Throws a message fit to show when it can't. */
export function readStatement(text: string): Statement {
  const table = parseCsv(text);
  // Some banks print account details above the real header.
  const headerAt = table.findIndex(isHeaderRow);
  const cols = headerAt >= 0 ? columnsFromHeader(table[headerAt]) : columnsFromFirstRow(table[0] ?? []);
  const body = headerAt >= 0 ? table.slice(headerAt + 1) : table;
  if (cols.date < 0 || cols.title < 0 || (cols.amount < 0 && cols.debit < 0)) {
    throw new Error('Couldn’t find the date, description and amount columns. Export the statement as CSV from your bank’s website and try that file.');
  }
  const dayFirst = body.some((r) => Number(/^(\d{1,2})[-/.]\d{1,2}[-/.]\d{2}/.exec(r[cols.date] ?? '')?.[1]) > 12);
  const rows: StatementRow[] = [];
  let unreadable = 0;
  for (const r of body) {
    const date = parseDay(r[cols.date], dayFirst);
    let amount = parseAmount(r[cols.amount]);
    if (cols.amount < 0) {
      const debit = parseAmount(r[cols.debit]);
      const credit = parseAmount(r[cols.credit]);
      amount = debit ? -Math.abs(debit) : credit ? Math.abs(credit) : null;
    }
    const title = (r[cols.title] ?? '').replace(/\s+/g, ' ').trim().slice(0, 255);
    if (date && amount && title) rows.push({ date, title, amount: Math.round(amount * 100) / 100 });
    else unreadable++;
  }
  if (!rows.length) throw new Error('There are no transactions in that file.');
  // Banks disagree on the sign. Statements hold more purchases than payments, so go with the majority.
  const negatives = rows.filter((r) => r.amount < 0).length;
  return { rows, unreadable, spendingIsNegative: cols.amount < 0 || negatives >= rows.length / 2 };
}

/** Paying a card off or moving money between accounts is not spending; counting it would double the total. */
export const isTransfer = (title: string) =>
  /\b(autopay|auto ?pay|e-?payment|payment (received|thank)|thank you|online payment|card payment|credit card pay|transfer|xfer)\b/i.test(title);

const GUESS: [RegExp, string][] = [
  [/grocer|market|supermarket|safeway|kroger|aldi|trader joe|whole ?foods|publix|wegmans|costco|h-?e-?b\b/i, 'Groceries'],
  [/coffee|cafe|starbucks|dunkin|restaurant|pizza|grill|kitchen|taco|burger|mcdonald|chipotle|doordash|uber ?eats|grubhub|bakery|\bbar\b/i, 'Dining Out'],
  [/shell|chevron|exxon|mobil\b|\bbp\b|fuel|gas station|7-?eleven/i, 'Gas'],
  [/metro|transit|\bmta\b|\bbart\b|amtrak|train/i, 'Public Transit'],
  [/\buber\b|\blyft\b|taxi|parking|toll/i, 'Transport'],
  [/airline|airways|hotel|airbnb|expedia|\bdelta air|united air/i, 'Travel'],
  [/netflix|spotify|hulu|disney ?plus|icloud|patreon|subscription|streaming/i, 'Subscriptions'],
  [/comcast|xfinity|internet|spectrum/i, 'Internet'], [/verizon|t-?mobile|at&t|wireless/i, 'Phone'],
  [/electric|water|utility|utilities|energy/i, 'Utilities'], [/\brent\b|property mgmt|apartments/i, 'Rent'],
  [/pharmacy|cvs|walgreens|medical|dental|clinic|doctor/i, 'Healthcare'], [/\bgym\b|fitness|yoga/i, 'Gym'],
  [/insurance|geico|progressive|state farm|allstate/i, 'Insurance'], [/cinema|theat(er|re)|ticketmaster|steam/i, 'Entertainment'],
  [/petco|petsmart|\bvet\b/i, 'Pets'], [/clothing|apparel|nike|h&m|zara|uniqlo/i, 'Clothing'],
];

/** What the user called this merchant last time beats any guess. */
export function guessCategory(title: string, known: Map<string, string>): string {
  return known.get(title.trim().toLowerCase()) ?? GUESS.find(([re]) => re.test(title))?.[1] ?? 'Other';
}

export const toExpense = (r: StatementRow, category: string): NewExpense => ({ date: r.date, title: r.title, amount: Math.abs(r.amount), category });
