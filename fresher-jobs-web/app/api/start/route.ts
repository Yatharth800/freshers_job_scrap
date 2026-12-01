import { ApifyClient } from "apify-client";
import { NextResponse } from "next/server";
import { authError } from "@/lib/auth";
import { planRuns } from "@/lib/actors";
import { ALL_SOURCES, MAX_TOTAL_RUNS } from "@/lib/config";
import type { RunRef, Source } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  const err = authError(req);
  if (err) return NextResponse.json({ error: err }, { status: err === "Wrong password." ? 401 : 500 });

  const body = await req.json().catch(() => ({}));
  const sources = (Array.isArray(body.sources) ? body.sources : []).filter((s: string): s is Source =>
    (ALL_SOURCES as string[]).includes(s));
  const keywords: string[] = (Array.isArray(body.keywords) ? body.keywords : [])
    .map((k: unknown) => String(k).trim().slice(0, 80)).filter(Boolean).slice(0, 5);
  const days = Math.min(Math.max(Number(body.days) || 7, 1), 30);
  const limit = Math.min(Math.max(Number(body.limit) || 30, 5), 100);
  const test = Boolean(body.test);

  if (!sources.length || !keywords.length) {
    return NextResponse.json({ error: "Pick at least one site and one keyword." }, { status: 400 });
  }
  const plan = planRuns({ sources, keywords, days, limit, test });
  if (plan.length > MAX_TOTAL_RUNS) {
    return NextResponse.json({ error: `Too many scraper runs (${plan.length}).` }, { status: 400 });
  }

  const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
  // .start() returns immediately - it does NOT wait for the scraper to finish.
  const settled = await Promise.allSettled(plan.map((p) => client.actor(p.actorId).start(p.input)));

  const runs: RunRef[] = [];
  const errors: string[] = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") runs.push({ runId: r.value.id, source: plan[i].source, label: plan[i].label });
    else errors.push(`${plan[i].label}: ${r.reason?.message ?? "failed to start"}`);
  });
  if (!runs.length) return NextResponse.json({ error: errors.join(" | ") || "Nothing started." }, { status: 502 });
  return NextResponse.json({ runs, errors });
}
