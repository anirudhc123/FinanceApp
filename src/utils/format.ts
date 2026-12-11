// ---------- Money (stored as integer paise) ----------

/** Formats paise as Indian Rupees with lakh/crore grouping, e.g. 12345678 -> ₹1,23,456.78 */
export function formatINR(paise: number, opts: { sign?: boolean } = {}): string {
  const negative = paise < 0;
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const fraction = abs % 100;

  const digits = String(rupees);
  let lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  if (rest) lastThree = ',' + lastThree;
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;

  const decimals = fraction ? '.' + String(fraction).padStart(2, '0') : '';
  const prefix = negative ? '-' : opts.sign && paise > 0 ? '+' : '';
  return `${prefix}₹${grouped}${decimals}`;
}

/** Compact form for chart labels: ₹950, ₹12.5K, ₹3.2L, ₹1.1Cr */
export function formatINRShort(paise: number): string {
  const r = Math.abs(paise) / 100;
  const sign = paise < 0 ? '-' : '';
  const trim = (n: number) => String(Number(n.toFixed(1)));
  if (r >= 1e7) return `${sign}₹${trim(r / 1e7)}Cr`;
  if (r >= 1e5) return `${sign}₹${trim(r / 1e5)}L`;
  if (r >= 1e3) return `${sign}₹${trim(r / 1e3)}K`;
  return `${sign}₹${Math.round(r)}`;
}

/** Parses user input like "1,250.50" into paise. Returns null if invalid. */
export function parseAmount(text: string, allowNegative = false): number | null {
  const cleaned = text.replace(/[,₹\s]/g, '');
  const pattern = allowNegative ? /^-?\d+(\.\d{1,2})?$/ : /^\d+(\.\d{1,2})?$/;
  if (!pattern.test(cleaned)) return null;
  return Math.round(parseFloat(cleaned) * 100);
}

/** Paise -> plain editable string, e.g. 125050 -> "1250.5" */
export function amountToInput(paise: number): string {
  return String(paise / 100);
}

// ---------- Dates (YYYY-MM-DD strings, local time) ----------

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): string {
  return toISODate(new Date());
}

export function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toISODate(d);
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** "2026-12-10" -> "10 Dec 2026" */
export function formatDate(s: string): string {
  const [y, m, d] = s.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Friendly header for transaction lists: Today / Yesterday / 10 Dec 2026 */
export function formatDayHeader(s: string): string {
  if (s === today()) return 'Today';
  if (s === daysAgo(1)) return 'Yesterday';
  return formatDate(s);
}

// Month keys are "YYYY-MM"
export function currentMonth(): string {
  return today().slice(0, 7);
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthLabel(key: string, short = false): string {
  const [y, m] = key.split('-').map(Number);
  return short ? MONTHS[m - 1] : `${MONTHS[m - 1]} ${y}`;
}

export function daysInMonth(key: string): number {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}
