/**
 * Cleans raw scraper results: normalise -> India filter -> fresher filter
 * -> score -> de-duplicate. (TypeScript port of processing.py)
 */
import {
  EXCLUDE_LEVEL_WORDS, EXCLUDE_TITLE_WORDS, INDIA_TERMS, MAX_EXPERIENCE_YEARS,
  MY_SKILLS, PREFERRED_CITIES,
} from "./config";
import type { Job, Stats } from "./types";

export type RawItem = Record<string, unknown> & { _source: string };

const BASE_URLS: Record<string, string> = {
  naukri: "https://www.naukri.com",
  linkedin: "https://www.linkedin.com",
  wellfound: "https://wellfound.com",
};
const TRUSTED_INDIA_SOURCES = new Set(["linkedin", "naukri", "indeed", "glassdoor"]);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRegex = (words: string[]) =>
  new RegExp(`(?<![a-z])(${words.map(esc).join("|")})(?![a-z])`, "i");

const INDIA_RE = wordRegex(INDIA_TERMS);
const SENIOR_TITLE_RE = wordRegex(EXCLUDE_TITLE_WORDS);
const SENIOR_LEVEL_RE = wordRegex(EXCLUDE_LEVEL_WORDS);
const FRESHER_RE =
  /fresher|entry[- ]level|graduate|trainee|intern(ship)?\b|junior|0\s*(-|to|–)\s*[12]\s*(years|yrs)|no experience/i;
const YEARS_RE = /(\d+)\s*\+?\s*(?:(?:-|to|–)\s*\d+\s*)?(?:years|yrs|year)/i;

// ---------- normalising ----------
const keyOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function text(v: unknown): string {
  if (v === null || v === undefined || typeof v === "boolean") return "";
  if (Array.isArray(v)) return v.map(text).filter(Boolean).join(", ");
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of ["name", "title", "label", "text", "displayName", "city"]) {
      if (o[k]) return text(o[k]);
    }
    return Object.values(o)
      .filter((x) => typeof x === "string" || typeof x === "number")
      .map(text).filter(Boolean).join(", ");
  }
  return String(v).trim();
}

export function pick(item: Record<string, unknown>, ...names: string[]): string {
  const lookup = new Map(Object.entries(item).map(([k, v]) => [keyOf(k), v]));
  for (const n of names) {
    const t = text(lookup.get(keyOf(n)));
    if (t) return t;
  }
  return "";
}

type Base = Omit<Job, "score" | "matchedSkills" | "category" | "sources">;

export function normalize(item: RawItem): Base {
  const source = item._source;
  let salary = pick(item, "salary", "salaryRange", "salaryText", "compensation", "salaryInfo", "salaryDetail");
  if (!salary) {
    const lo = pick(item, "min_amount", "minSalary");
    const hi = pick(item, "max_amount", "maxSalary");
    if (lo || hi) salary = `${pick(item, "currency")} ${lo}-${hi} ${pick(item, "interval")}`.trim();
  }
  let link = pick(item, "jobUrl", "job_url", "url", "link", "jobLink", "jdURL", "staticUrl", "applyUrl", "job_url_direct");
  if (link.startsWith("/")) link = (BASE_URLS[source] ?? "") + link;

  return {
    source,
    title: pick(item, "title", "jobTitle", "position", "jobName", "role"),
    company: pick(item, "companyName", "company", "organization", "employer"),
    location: pick(item, "location", "jobLocation", "locations", "formattedLocation", "city"),
    link,
    posted: pick(item, "postedAt", "postedDate", "datePosted", "date_posted", "publishedAt", "postedTime", "createdDate", "footerPlaceholderLabel", "jobAge"),
    experience: pick(item, "experience", "experienceText", "experienceRequired", "seniorityLevel", "experienceLevel", "yearsOfExperience"),
    salary,
    jobType: pick(item, "employmentType", "jobType", "job_type", "contractType", "workType"),
    skills: pick(item, "skills", "keySkills", "tagsAndSkills", "tags"),
    description: pick(item, "descriptionText", "description", "jobDescription", "snippet", "shortDescription"),
  };
}

// ---------- filters ----------
const isIndia = (j: Base) =>
  j.location ? INDIA_RE.test(j.location) : TRUSTED_INDIA_SOURCES.has(j.source);

const firstYears = (t: string) => {
  const m = YEARS_RE.exec(t || "");
  return m ? parseInt(m[1], 10) : null;
};

const fresherSignal = (j: Base) =>
  FRESHER_RE.test(`${j.title} ${j.experience} ${j.jobType} ${j.description.slice(0, 1500)}`);

function isFresherFriendly(j: Base): boolean {
  if (SENIOR_TITLE_RE.test(j.title)) return false;
  if (SENIOR_LEVEL_RE.test(j.experience)) return false;
  const expYears = firstYears(j.experience);
  if (expYears !== null && expYears > MAX_EXPERIENCE_YEARS) return false;
  const descYears = firstYears(j.description);
  if (descYears !== null && descYears > MAX_EXPERIENCE_YEARS && !fresherSignal(j)) return false;
  return true;
}

// ---------- scoring & de-duplication ----------
const contains = (t: string, term: string) =>
  new RegExp(`(?<![a-z])${esc(term)}(?![a-z])`).test(t);

function toJob(j: Base): Job {
  const blob = `${j.title} ${j.skills} ${j.description}`.toLowerCase();
  const matched = MY_SKILLS.filter((s) => contains(blob, s));
  const title = j.title.toLowerCase();
  const loc = j.location.toLowerCase();

  const category: Job["category"] =
    title.includes("intern") || j.jobType.toLowerCase().includes("intern")
      ? "Internship"
      : fresherSignal(j) ? "Fresher / Entry" : "Other";

  let score = matched.length * 10;
  if (category !== "Other") score += 15;
  if (PREFERRED_CITIES.some((c) => loc.includes(c) || blob.slice(0, 300).includes(c))) score += 10;

  return { ...j, score, matchedSkills: matched.join(", "), category, sources: [j.source] };
}

const clean = (s: string) => s.toLowerCase().replace(/\W+/g, " ").trim();

function dedupe(jobs: Job[]): Job[] {
  const best = new Map<string, Job>();
  for (const job of jobs) {
    const city = clean(job.location.split(/[,/|]/)[0]);
    const key = `${clean(job.title)}|${clean(job.company)}|${city}`;
    const kept = best.get(key);
    if (!kept) { best.set(key, job); continue; }
    const sources = Array.from(new Set([...kept.sources, ...job.sources]));
    const winner = job.score > kept.score ? job : kept;
    const loser = winner === job ? kept : job;
    winner.sources = sources;
    for (const f of ["link", "salary", "experience", "posted"] as const) {
      if (!winner[f] && loser[f]) winner[f] = loser[f];
    }
    best.set(key, winner);
  }
  return Array.from(best.values());
}

export function processItems(raw: RawItem[]): { jobs: Job[]; stats: Stats } {
  const withTitle = raw.map(normalize).filter((j) => j.title);
  const india = withTitle.filter(isIndia);
  const fresher = india.filter(isFresherFriendly);
  const jobs = dedupe(fresher.map(toJob)).sort((a, b) => b.score - a.score);
  return {
    jobs,
    stats: {
      raw: raw.length, withTitle: withTitle.length, india: india.length,
      fresherFriendly: fresher.length, unique: jobs.length,
    },
  };
}
