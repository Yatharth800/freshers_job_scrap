import { ApifyClient } from "apify-client";
import { NextResponse } from "next/server";
import { authError } from "@/lib/auth";
import { processItems, type RawItem } from "@/lib/process";
import type { RunRef } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  const err = authError(req);
  if (err) return NextResponse.json({ error: err }, { status: err === "Wrong password." ? 401 : 500 });

  const { runs } = (await req.json().catch(() => ({}))) as { runs?: RunRef[] };
  if (!Array.isArray(runs) || runs.length > 30) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
  const batches = await Promise.all(
    runs.map(async (r): Promise<RawItem[]> => {
      try {
        const run = await client.run(String(r.runId)).get();
        if (!run || run.status !== "SUCCEEDED") return [];
        const { items } = await client.dataset(run.defaultDatasetId).listItems({ limit: 500 });
        return (items as Record<string, unknown>[]).map((item) => ({
          ...item,
          // the Indeed actor reports which site each job came from
          _source: r.source === "indeed" ? String(item.site ?? "indeed").toLowerCase() : r.source,
        }));
      } catch {
        return [];
      }
    }),
  );
  return NextResponse.json(processItems(batches.flat()));
}
