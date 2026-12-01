"use client";

import { useMemo, useRef, useState } from "react";
import { ALL_SOURCES, DEFAULT_KEYWORDS, SOURCE_LABELS } from "@/lib/config";
import type { Job, RunRef, RunStatus, Source, Stats } from "@/lib/types";

const DONE = ["SUCCEEDED", "FAILED", "ABORTED", "TIMED-OUT"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Home() {
  const [password, setPassword] = useState("");
  const [keywords, setKeywords] = useState(DEFAULT_KEYWORDS.join("\n"));
  const [sources, setSources] = useState<Source[]>([...ALL_SOURCES]);
  const [days, setDays] = useState(7);
  const [limit, setLimit] = useState(30);
  const [test, setTest] = useState(true);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [statuses, setStatuses] = useState<RunStatus[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const cancel = useRef(false);

  async function api<T>(path: string, payload: unknown): Promise<T> {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-app-password": password },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data as T;
  }

  async function run() {
    setBusy(true); setError(""); setJobs([]); setStats(null); setStatuses([]);
    cancel.current = false;
    try {
      const start = await api<{ runs: RunRef[]; errors: string[] }>("/api/start", {
        sources, test, days, limit,
        keywords: keywords.split("\n").map((k) => k.trim()).filter(Boolean),
      });
      if (start.errors.length) setError("Some scrapers did not start: " + start.errors.join(" | "));
      setStatuses(start.runs.map((r) => ({ ...r, status: "RUNNING" })));

      let current: RunStatus[] = [];
      const deadline = Date.now() + 20 * 60_000;
      while (Date.now() < deadline && !cancel.current) {
        await sleep(5000);
        const s = await api<{ statuses: RunStatus[] }>("/api/status", { runs: start.runs });
        current = s.statuses;
        setStatuses(current);
        if (current.every((r) => DONE.includes(r.status))) break;
      }
      if (cancel.current) return;
      const ok = current.filter((r) => r.status === "SUCCEEDED");
      if (!ok.length) throw new Error("No scraper finished successfully. Check your Apify credits.");
      const out = await api<{ jobs: Job[]; stats: Stats }>("/api/results", { runs: ok });
      setJobs(out.jobs); setStats(out.stats);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const shown = useMemo(() => {
    const q = search.toLowerCase();
    return jobs.filter((j) =>
      (category === "all" || j.category === category) &&
      (!q || `${j.title} ${j.company} ${j.location} ${j.matchedSkills}`.toLowerCase().includes(q)));
  }, [jobs, search, category]);

  function downloadCsv() {
    const head = ["Score", "Title", "Company", "Location", "Category", "Experience", "Salary", "Posted", "Found on", "Skills matched", "Link"];
    const q = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = shown.map((j) => [j.score, j.title, j.company, j.location, j.category, j.experience,
      j.salary, j.posted, j.sources.join(" + "), j.matchedSkills, j.link].map(q).join(","));
    const blob = new Blob(["\uFEFF" + [head.map(q).join(","), ...rows].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `fresher-jobs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const toggle = (s: Source) =>
    setSources((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  return (
    <main>
      <h1>Fresher Jobs India</h1>
      <p className="sub">Fresher jobs and internships from LinkedIn, Naukri, Indeed, Glassdoor and Wellfound, ranked by your skills.</p>

      <div className="grid">
        <section className="card">
          <h2>Search</h2>
          <label htmlFor="pw">Password</label>
          <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />

          <label htmlFor="kw">Keywords (one per line, max 5)</label>
          <textarea id="kw" value={keywords} onChange={(e) => setKeywords(e.target.value)} />

          <label>Sites</label>
          <div className="checks">
            {ALL_SOURCES.map((s) => (
              <label key={s}>
                <input type="checkbox" checked={sources.includes(s)} onChange={() => toggle(s)} />
                {SOURCE_LABELS[s]}
              </label>
            ))}
          </div>

          <div className="row">
            <div>
              <label htmlFor="days">Posted within</label>
              <select id="days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                {[1, 3, 7, 15, 30].map((d) => <option key={d} value={d}>{d} day{d > 1 ? "s" : ""}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="limit">Jobs per search</label>
              <input id="limit" type="number" min={5} max={100} value={limit} onChange={(e) => setLimit(Number(e.target.value))} />
            </div>
          </div>

          <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 400 }}>
            <input type="checkbox" checked={test} onChange={(e) => setTest(e.target.checked)} />
            Test mode (1 keyword, 10 jobs per site - cheapest)
          </label>

          <div className="actions">
            <button onClick={run} disabled={busy || !password || !sources.length}>
              {busy ? "Running..." : test ? "Run test search" : "Run full search"}
            </button>
            {busy && <button className="secondary" onClick={() => { cancel.current = true; setBusy(false); }}>Stop waiting</button>}
          </div>
          {error && <p className="error">{error}</p>}
        </section>

        <section className="card">
          <h2>Progress</h2>
          {statuses.length === 0 ? (
            <p className="muted">Scrapers take 1-5 minutes. Progress shows here.</p>
          ) : (
            <ul className="runs">
              {statuses.map((r) => (
                <li key={r.runId}><span>{r.label}</span><span className={`badge ${r.status}`}>{r.status}</span></li>
              ))}
            </ul>
          )}
          {stats && (
            <p className="muted" style={{ marginTop: 12 }}>
              Scraped {stats.raw} → India {stats.india} → fresher-friendly {stats.fresherFriendly} → unique {stats.unique}
            </p>
          )}
        </section>
      </div>

      {jobs.length > 0 && (
        <section className="card">
          <h2>{shown.length} jobs</h2>
          <div className="tools">
            <input type="text" placeholder="Filter by title, company, city, skill..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              <option>Internship</option>
              <option>Fresher / Entry</option>
              <option>Other</option>
            </select>
            <button className="secondary" onClick={downloadCsv}>Download CSV</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Score</th><th>Job</th><th>Location</th><th>Type</th><th>Pay</th><th>Posted</th><th>Found on</th><th /></tr>
              </thead>
              <tbody>
                {shown.map((j, i) => (
                  <tr key={`${j.link}-${i}`}>
                    <td className="score">{j.score}</td>
                    <td><strong>{j.title}</strong><br /><span className="muted">{j.company}</span>
                      {j.matchedSkills && <><br /><span className="muted">{j.matchedSkills}</span></>}</td>
                    <td>{j.location}</td>
                    <td>{j.category}</td>
                    <td>{j.salary}</td>
                    <td>{j.posted}</td>
                    <td>{j.sources.join(" + ")}</td>
                    <td>{j.link && <a href={j.link} target="_blank" rel="noopener noreferrer">Open</a>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
