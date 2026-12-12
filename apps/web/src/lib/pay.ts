/**
 * Turns free-text compensation ("₹25,000–35,000/month", "8-25 LPA", "Stipend: ₹75,000 / Month…")
 * into a monthly INR range so jobs can be filtered and sorted by pay.
 *
 * Rules:
 * - Only the main figure counts: text in brackets and anything after "after PPO", "on conversion", "post…" is ignored
 *   (e.g. "₹25,000/month (8 LPA PPO)" → ₹25k/month).
 * - LPA / lakh / "per annum" / "/year" are yearly; "/month", "pm", "stipend" are monthly.
 * - With no unit: ≥ ₹2,00,000 is treated as yearly, below that as monthly.
 * - Non-INR amounts ($, €, £) and "competitive / not disclosed" return null rather than a guess.
 */
export type Pay = { min: number; max: number }; // monthly INR

const LAKH = 100_000;

function toNumber(raw: string, suffix: string | undefined): number {
  const n = parseFloat(raw.replace(/,/g, ""));
  if (!isFinite(n)) return NaN;
  const s = (suffix || "").toLowerCase();
  if (s === "k") return n * 1_000;
  if (/^(l|lac|lakh|lakhs|lpa)$/.test(s)) return n * LAKH;
  if (/^(cr|crore)$/.test(s)) return n * 100 * LAKH;
  return n;
}

/** Like parsePay, but drops internship pay above ₹2L/month — almost always a typo or the post-conversion salary. */
export function parseJobPay(salary: string | null | undefined, title: string): Pay | null {
  const p = parsePay(salary);
  if (p && /\bintern(ship)?s?\b|\btrainee\b/i.test(title) && p.max > 2 * LAKH) return null;
  return p;
}

export function parsePay(input?: string | null): Pay | null {
  if (!input) return null;
  let s = input.toLowerCase().replace(/[–—−]/g, "-").replace(/\s+/g, " ").trim();
  if (/\bunpaid\b|\bno stipend\b|\bvolunteer\b/.test(s)) return { min: 0, max: 0 };
  if (/[$€£]|\busd\b|\beur\b|\bgbp\b/.test(s)) return null;

  // Main figure only.
  s = s.replace(/\([^)]*\)/g, " ");
  s = s.split(/\b(?:after|post|on conversion|upon conversion|ppo|conversion|then|full[- ]time offer)\b|[;|]/)[0];
  // "₹80,000/month / 15-30 LPA": a slash followed by another amount starts an alternative — keep the first.
  s = s.split(/\s\/\s*(?=[₹\d]|inr|rs)/)[0];
  // "Stipend: ₹75,000 / Month, Salary …" → first clause with a number
  const clause = s.split(/,(?!\d{2,3}\b)/).find((c) => /\d/.test(c)) ?? s;

  const yearly = /\b(lpa|lakhs?|lacs?|per annum|p\.?a\.?|annum|annual|per year|\/ ?year|\/ ?yr|yearly|ctc)\b/.test(clause) || /\d\s*l\b/.test(clause);
  const monthly = /\b(per month|\/ ?month|\/ ?mo|monthly|p\.?m\.?|month|stipend)\b/.test(clause);

  // Numbers with optional k / L / lakh suffixes; Indian digit grouping allowed (1,20,000).
  const re = /(\d[\d,]*(?:\.\d+)?)\s*(k|l|lac|lakhs?|lpa|cr|crore)?\b/g;
  const nums: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(clause))) {
    let v = toNumber(m[1], m[2]);
    // "8-25 LPA": the unit after the second number applies to the first too.
    if (!m[2] && nums.length === 0 && v < 1_000) {
      const after = clause.slice(re.lastIndex).match(/^\s*(?:-|to)\s*(?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d+)?\s*(k|l|lac|lakhs?|lpa|cr|crore)\b/);
      if (after) v = toNumber(m[1], after[1]);
    }
    if (isFinite(v) && v > 0) nums.push(v);
    if (nums.length === 2) break;
  }
  if (!nums.length) return null;

  // Drop tiny numbers that are clearly not money (e.g. "0-1 years", "3 months") when a real amount exists.
  const money = nums.filter((n) => n >= 1_000 || yearly);
  if (!money.length) return null;
  let [lo, hi] = money.length > 1 ? [Math.min(...money), Math.max(...money)] : [money[0], money[0]];

  // "8-25 LPA" without a parsed suffix on numbers but yearly context: small numbers are lakhs.
  if (yearly && hi < 1_000) {
    lo *= LAKH;
    hi *= LAKH;
  }
  const isYearly = yearly && !monthly ? true : monthly ? false : hi >= 2 * LAKH;
  const div = isYearly ? 12 : 1;
  const min = Math.round(lo / div);
  const max = Math.round(hi / div);
  // Sanity: monthly pay between ₹500 and ₹50L.
  if (max < 500 || max > 50 * LAKH) return null;
  return { min, max };
}

/** "₹25k–35k/mo" style label for a normalized range. */
export function formatMonthly(p: Pay) {
  const f = (n: number) => (n >= LAKH ? `₹${+(n / LAKH).toFixed(n % LAKH ? 1 : 0)}L` : n >= 1000 ? `₹${Math.round(n / 1000)}k` : `₹${n}`);
  if (p.max === 0) return "Unpaid";
  return p.min === p.max ? `${f(p.min)}/mo` : `${f(p.min)}–${f(p.max)}/mo`;
}
