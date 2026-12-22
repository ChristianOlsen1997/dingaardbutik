import { siteUrl } from "@/data/site";
import { z } from "zod";

const event = z.object({
  visit: z.boolean(),
  farm: z.string().min(1).max(200).nullable(),
}).strict();

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (process.env.VERCEL_ENV !== "production" ||
      (origin !== siteUrl && origin !== "https://dingaardbutik.dk") ||
      request.headers.get("content-type") !== "application/json") {
    return new Response(null, { status: 403 });
  }
  const parsed = event.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.visit && !parsed.data.farm)) {
    return new Response(null, { status: 400 });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return new Response(null, { status: 503 });
  const result = await fetch(url + "/rest/v1/rpc/record_web_view", {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ p_visit: parsed.data.visit, p_farm: parsed.data.farm }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  return new Response(null, { status: result?.ok ? 204 : 503 });
}
