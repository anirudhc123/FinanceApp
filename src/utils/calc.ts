// Small, safe calculator for amount fields: supports + − × ÷ with normal precedence
// (× and ÷ before + and −), decimals, and a leading minus. No eval().

export const OPERATORS = ['+', '−', '×', '÷'] as const;
export type Operator = (typeof OPERATORS)[number];

/** Normalises typed/pasted symbols to the keypad's: * -> ×, / -> ÷, - -> −, strips commas/₹/spaces. */
export function normalizeExpr(s: string): string {
  return s.replace(/[,₹\s]/g, '').replace(/\*/g, '×').replace(/x/gi, '×').replace(/\//g, '÷').replace(/-/g, '−');
}

export function isOperator(ch: string): ch is Operator {
  return (OPERATORS as readonly string[]).includes(ch);
}

/** True if the expression contains an operator after its first character, i.e. it's a calculation. */
export function hasOperation(expr: string): boolean {
  return /[+−×÷]/.test(normalizeExpr(expr).slice(1));
}

/**
 * Evaluates an expression and returns the value in rupees rounded to 2 decimals,
 * or null if it's empty/invalid. A trailing operator is ignored ("10+" -> 10).
 */
export function evaluate(input: string): number | null {
  let expr = normalizeExpr(input);
  while (expr && isOperator(expr[expr.length - 1])) expr = expr.slice(0, -1);
  if (!expr) return null;

  const tokens = expr.match(/\d*\.?\d+|\d+\.|[+−×÷]/g);
  if (!tokens || tokens.join('') !== expr) return null;

  // Build alternating number/operator list, allowing a leading minus.
  const nums: number[] = [];
  const ops: Operator[] = [];
  let i = 0;
  let sign = 1;
  if (tokens[0] === '−') { sign = -1; i = 1; } else if (tokens[0] === '+') { i = 1; }
  let expectNumber = true;
  for (; i < tokens.length; i++) {
    const t = tokens[i];
    if (expectNumber) {
      if (isOperator(t)) return null;
      const n = parseFloat(t);
      if (!isFinite(n)) return null;
      nums.push(nums.length === 0 ? sign * n : n);
    } else {
      if (!isOperator(t)) return null;
      ops.push(t);
    }
    expectNumber = !expectNumber;
  }
  if (nums.length === 0 || nums.length !== ops.length + 1) return null;

  // First pass: × and ÷
  const n2: number[] = [nums[0]];
  const o2: Operator[] = [];
  for (let k = 0; k < ops.length; k++) {
    const op = ops[k];
    const next = nums[k + 1];
    if (op === '×') n2[n2.length - 1] *= next;
    else if (op === '÷') {
      if (next === 0) return null;
      n2[n2.length - 1] /= next;
    } else {
      o2.push(op);
      n2.push(next);
    }
  }
  // Second pass: + and −
  let result = n2[0];
  for (let k = 0; k < o2.length; k++) result = o2[k] === '+' ? result + n2[k + 1] : result - n2[k + 1];

  if (!isFinite(result)) return null;
  return Math.round(result * 100) / 100;
}

/** Expression -> integer paise, or null if invalid / not allowed. */
export function exprToPaise(expr: string, { allowNegative = false, allowZero = false } = {}): number | null {
  const v = evaluate(expr);
  if (v == null) return null;
  const paise = Math.round(v * 100);
  if (!allowNegative && paise < 0) return null;
  if (!allowZero && paise === 0) return null;
  return paise;
}

/**
 * Applies one keypad press to the current expression and returns the new expression.
 * Keeps input tidy: one decimal point per number, max 2 decimals, no double operators.
 */
export function applyKey(expr: string, key: string): string {
  if (key === 'C') return '';
  if (key === '⌫') return expr.slice(0, -1);
  if (key === '=') {
    const v = evaluate(expr);
    return v == null ? expr : String(v).replace('-', '−');
  }

  const last = expr[expr.length - 1] ?? '';
  const currentNumber = expr.split(/[+−×÷]/).pop() ?? '';

  if (isOperator(key)) {
    if (!expr) return key === '−' ? '−' : '';
    if (expr === '−') return expr;
    if (isOperator(last)) return expr.slice(0, -1) + key; // replace operator
    if (last === '.') return expr.slice(0, -1) + key;
    return expr + key;
  }
  if (key === '.') {
    if (currentNumber.includes('.')) return expr;
    return expr + (currentNumber === '' ? '0.' : '.');
  }
  // digit
  if (/^\d+\.\d{2}$/.test(currentNumber)) return expr; // already 2 decimals
  if (currentNumber === '0') return expr.slice(0, -1) + key; // avoid leading zeros like "05"
  if (expr.length >= 40) return expr;
  return expr + key;
}

/** Paise -> editable expression, e.g. 125050 -> "1250.5", -2500 -> "−25" */
export function paiseToExpr(paise: number): string {
  return String(paise / 100).replace('-', '−');
}
