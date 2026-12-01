import { ApifyClient } from "apify-client";
import { NextResponse } from "next/server";
import { authError } from "@/lib/auth";
import type { RunRef, RunStatus } from "@/lib/types";

export const maxDuration = 30;

export async function POST(req: Request) {
  const err = authError(req);
  if (err) return NextResponse.json({ error: err }, { status: err === "Wrong password." ? 401 : 500 });

  const { runs } = (await req.json().catch(() => ({}))) as { runs?: RunRef[] };
  if (!Array.isArray(runs) || runs.length > 30) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
  const statuses: RunStatus[] = await Promise.all(
    runs.map(async (r) => {
      try {
        const run = await client.run(String(r.runId)).get();
        return { ...r, status: run?.status ?? "UNKNOWN" };
      } catch {
        return { ...r, status: "FAILED" };
      }
    }),
  );
  return NextResponse.json({ statuses });
}
