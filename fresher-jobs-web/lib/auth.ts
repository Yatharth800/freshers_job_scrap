import { timingSafeEqual } from "crypto";

/** Returns an error message, or null if the request is allowed. */
export function authError(req: Request): string | null {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return "Server is missing the APP_PASSWORD environment variable.";
  if (!process.env.APIFY_TOKEN) return "Server is missing the APIFY_TOKEN environment variable.";
  const given = req.headers.get("x-app-password") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "Wrong password.";
  return null;
}
