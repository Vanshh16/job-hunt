import { Prisma } from "@prisma/client";
import { prisma } from "./db";

/**
 * Job search with whole-word matching, synonyms and relevance ranking.
 *
 * Why not plain `contains`: substrings caused false hits ("ai" in "maintain", "java" in "javascript"),
 * and searching the original Telegram post matched every job listed in the same roundup post.
 */

// Each group: any of these phrases counts as the same thing. Keys are matched as words or phrases in the query.
const SYNONYM_GROUPS: string[][] = [
  ["sde", "swe", "software engineer", "software development engineer", "software developer", "sde 1", "sde i"],
  ["frontend", "front end", "front-end", "fe", "ui developer"],
  ["backend", "back end", "back-end", "be developer"],
  ["fullstack", "full stack", "full-stack", "mern", "mean stack"],
  ["data analyst", "data analytics", "da", "analytics"],
  ["business analyst", "ba", "business analytics"],
  ["data scientist", "data science", "ds"],
  ["data engineer", "data engineering", "de", "etl"],
  ["business intelligence", "bi", "power bi", "tableau"],
  ["machine learning", "ml", "deep learning"],
  ["ai", "artificial intelligence", "genai", "gen ai", "generative ai", "llm"],
  ["product manager", "pm", "product management"],
  ["associate product manager", "apm"],
  ["product analyst"],
  ["qa", "quality assurance", "sdet", "test engineer", "testing"],
  ["devops", "sre", "site reliability", "cloud engineer"],
  ["javascript", "js"],
  ["typescript", "ts"],
  ["node", "nodejs", "node.js"],
  ["react", "reactjs", "react.js"],
  ["next", "nextjs", "next.js"],
  ["golang", "go developer"],
  ["intern", "internship", "interns", "trainee"],
  ["fresher", "freshers", "entry level", "entry-level", "graduate", "new grad"],
  ["remote", "work from home", "wfh"],
  ["bangalore", "bengaluru", "blr"],
  ["gurgaon", "gurugram", "ggn"],
  ["mumbai", "bombay"],
  ["delhi", "new delhi", "ncr"],
];

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const GROUP_OF = new Map<string, string[]>();
for (const g of SYNONYM_GROUPS) for (const p of g) GROUP_OF.set(norm(p), g);
const MAX_PHRASE_WORDS = 4;

/** Split a query into terms: "quoted phrases", known multi-word phrases (e.g. "data analyst"), then single words. */
export function parseQuery(q: string): string[][] {
  const out: string[][] = [];
  const quoted = [...q.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  for (const ph of quoted) out.push([norm(ph)]);
  const words = norm(q.replace(/"[^"]*"/g, " ")).split(" ").filter(Boolean);
  for (let i = 0; i < words.length; ) {
    let matched = false;
    for (let n = Math.min(MAX_PHRASE_WORDS, words.length - i); n >= 1; n--) {
      const phrase = words.slice(i, i + n).join(" ");
      const g = GROUP_OF.get(phrase);
      if (g || n === 1) {
        out.push(g ?? [phrase]);
        i += n;
        matched = true;
        break;
      }
    }
    if (!matched) i++;
  }
  return out.slice(0, 8);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Postgres regex for one term: word-start match; short words (≤4 chars) must match the whole word. */
function termRegex(alts: string[]) {
  const parts = alts.map((a) => {
    const body = escapeRe(a).replace(/\\?[ \-]+/g, "[\\s\\-_/]*");
    return a.replace(/[^a-z0-9]/g, "").length <= 4 ? `${body}\\M` : body;
  });
  return `\\m(${parts.join("|")})`;
}

/** Words to highlight in the UI for this query. */
export function highlightTerms(q: string) {
  return [...new Set(parseQuery(q).flat())].sort((a, b) => b.length - a.length);
}

/**
 * Returns matching job ids with a relevance score. Every term must match somewhere
 * (title, company, location, experience/eligibility, description or your notes); title and company count most.
 */
export async function searchJobs(q: string): Promise<Map<string, number>> {
  const terms = parseQuery(q);
  if (!terms.length) return new Map();
  const regs = terms.map(termRegex);
  const conds = regs.map(
    (r) => Prisma.sql`(title ~* ${r} OR company ~* ${r} OR coalesce(location,'') ~* ${r} OR coalesce(experience,'') ~* ${r}
      OR coalesce(eligibility,'') ~* ${r} OR coalesce(description,'') ~* ${r} OR coalesce(notes,'') ~* ${r})`,
  );
  const scores = regs.map(
    (r) => Prisma.sql`(CASE WHEN title ~* ${r} THEN 10 ELSE 0 END
      + CASE WHEN company ~* ${r} THEN 8 ELSE 0 END
      + CASE WHEN coalesce(location,'') ~* ${r} THEN 3 ELSE 0 END
      + CASE WHEN coalesce(experience,'') ~* ${r} OR coalesce(eligibility,'') ~* ${r} THEN 2 ELSE 0 END
      + CASE WHEN coalesce(description,'') ~* ${r} THEN 2 ELSE 0 END)`,
  );
  const phrase = norm(q.replace(/"/g, ""));
  const phraseBonus = phrase.includes(" ") ? Prisma.sql` + CASE WHEN title ILIKE ${"%" + phrase + "%"} THEN 15 ELSE 0 END` : Prisma.empty;
  const rows = await prisma.$queryRaw<{ id: string; rel: number }[]>`
    SELECT id, (${Prisma.join(scores, " + ")}${phraseBonus})::int AS rel
    FROM "Job"
    WHERE ${Prisma.join(conds, " AND ")}`;
  return new Map(rows.map((r) => [r.id, Number(r.rel)]));
}
