import type { Source } from "./types";
import { LOCATION, MULTIBOARD_SITES, WELLFOUND_ROLES } from "./config";

export interface PlannedRun {
  source: Source;
  label: string;
  actorId: string;
  input: Record<string, unknown>;
}

export interface PlanOptions {
  sources: Source[];
  keywords: string[];
  days: number;
  limit: number;
  test: boolean;
}

const linkedinDate = (days: number) =>
  days <= 1 ? "r86400" : days <= 7 ? "r604800" : "r2592000";

const naukriAge = (days: number) =>
  String([1, 3, 7, 15, 30].find((d) => days <= d) ?? 30);

/** Turns the user's choices into a list of Apify Actor runs (same inputs as the Python version). */
export function planRuns(o: PlanOptions): PlannedRun[] {
  const keywords = o.test ? o.keywords.slice(0, 1) : o.keywords;
  const limit = o.test ? Math.min(o.limit, 10) : o.limit;
  const roles = o.test ? WELLFOUND_ROLES.slice(0, 1) : WELLFOUND_ROLES;
  const runs: PlannedRun[] = [];

  if (o.sources.includes("linkedin")) {
    for (const kw of keywords) {
      runs.push({
        source: "linkedin",
        label: `LinkedIn: ${kw}`,
        actorId: "valig/linkedin-jobs-scraper",
        input: { keywords: kw, location: LOCATION, datePosted: linkedinDate(o.days), limit },
      });
    }
  }
  if (o.sources.includes("naukri")) {
    for (const kw of keywords) {
      runs.push({
        source: "naukri",
        label: `Naukri: ${kw}`,
        actorId: "valig/naukri-jobs-scraper",
        input: {
          keywords: kw, location: LOCATION, experience: 0,
          jobAge: naukriAge(o.days), sort: "f", limit,
        },
      });
    }
  }
  if (o.sources.includes("indeed")) {
    runs.push({
      source: "indeed",
      label: "Indeed + Glassdoor",
      actorId: "openclawai/job-board-scraper",
      input: {
        searchTerms: keywords.slice(0, 5), location: LOCATION, sites: MULTIBOARD_SITES,
        countryIndeed: "india", hoursOld: o.days * 24, maxResults: Math.min(limit, 100),
        descriptionFormat: "markdown",
      },
    });
  }
  if (o.sources.includes("wellfound")) {
    runs.push({
      source: "wellfound",
      label: "Wellfound",
      actorId: "memo23/wellfound-jobs-scraper",
      input: {
        keyword: roles.join(", "), location: "india", experience: "junior",
        fromDate: "30d", sort: "newest", maxItems: limit * 2,
        descriptionFormat: "text", compact: true,
      },
    });
  }
  return runs;
}
