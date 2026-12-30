// ics-proxy — fetches a private Google / iCloud / Outlook calendar feed for the signed-in user.
// Browsers can't read those feeds directly (CORS), so the app asks this function instead.
// Deploy: Supabase dashboard → Edge Functions → Deploy a new function → Via editor → name it "ics-proxy".
import { createClient } from "jsr:@supabase/supabase-js@2";

const ALLOWED_HOSTS = [
  /(^|\.)google\.com$/,          // calendar.google.com secret iCal address
  /(^|\.)icloud\.com$/,          // pXX-caldav.icloud.com public calendar links
  /(^|\.)outlook\.(live|office|office365)\.com$/,
];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  // Only signed-in people can use this, so it can't be abused as an open proxy.
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: "Sign in to load calendars." }, 401);

  let target: URL;
  try {
    const { url } = await req.json();
    target = new URL(String(url ?? "").trim().replace(/^webcal:\/\//i, "https://"));
  } catch {
    return json({ error: "That doesn't look like a calendar link." }, 400);
  }
  if (target.protocol !== "https:") return json({ error: "Use an https:// or webcal:// link." }, 400);
  if (!ALLOWED_HOSTS.some((r) => r.test(target.hostname))) {
    return json({ error: "Only Google, iCloud or Outlook calendar links are supported." }, 400);
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(target.toString(), {
      signal: ctrl.signal,
      redirect: "follow",
      headers: { "Accept": "text/calendar, */*", "User-Agent": "planner-2027-calendar" },
    });
    if (!res.ok) {
      return json({ error: `The calendar service answered ${res.status}. Check that the link is still valid.` }, 502);
    }
    const text = await res.text();
    if (text.length > 8_000_000) return json({ error: "That calendar is too large to load." }, 413);
    if (!text.includes("BEGIN:VCALENDAR")) return json({ error: "That link did not return a calendar." }, 422);
    return new Response(text, {
      headers: { ...cors, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (e) {
    const timedOut = e instanceof DOMException && e.name === "AbortError";
    return json({ error: timedOut ? "The calendar took too long to respond. Try again." : "Could not reach that calendar." }, 502);
  } finally {
    clearTimeout(timer);
  }
});
