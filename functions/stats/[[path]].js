// /stats: Yehor's private dashboard for the $3,000-by-New-Year goal.
//
//   GET  /stats            login page, or the dashboard when signed in
//   POST /stats/login      {code} -> HttpOnly session cookie (30 days). Rate-limited per IP and overall.
//   POST /stats/logout
//   GET  /stats/data       everything the dashboard shows (signed in only)
//   POST /stats/push       tracker snapshot from Freelance/tools/push-stats.mjs (Authorization: Bearer <push key>)
//
// Secrets (only hashes of the code and push key are stored): STATS_CODE_HASH, STATS_PUSH_HASH, STRIPE_KEY.
// Storage: KV STATS (sessions, snapshot, Stripe cache, counters). Read-only D1: ASSISTANT_DB, VOUCHERS_DB.

import { LOGIN_HTML, DASHBOARD_HTML } from "./_pages.js";
import { buildData } from "./_data.js";

const COOKIE = "rz_stats";
const SESSION_TTL = 30 * 24 * 3600;
const MAX_SNAPSHOT = 512 * 1024;

const HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

const html = (body, status = 200, extra = {}) => new Response(body, { status, headers: { ...HEADERS, "Content-Type": "text/html; charset=utf-8", ...extra } });
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, "Content-Type": "application/json", ...extra } });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Constant-time compare of two hex strings of the same length.
function sameHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || !a) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const cookieOf = (request, name) => {
  const m = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? m[1] : "";
};

async function signedIn(env, request) {
  const token = cookieOf(request, COOKIE);
  if (!/^[0-9a-f]{64}$/.test(token)) return false;
  return Boolean(await env.STATS.get(`sess:${await sha256(token)}`));
}

// Fixed-window counter in KV; true while under max.
async function under(env, key, max, windowSec) {
  const k = `rl:${key}:${Math.floor(Date.now() / 1000 / windowSec)}`;
  const n = Number(await env.STATS.get(k)) || 0;
  if (n >= max) return false;
  await env.STATS.put(k, String(n + 1), { expirationTtl: Math.max(60, windowSec + 60) });
  return true;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const path = (params.path || []).join("/");
  if (!env.STATS) return json({ error: "not configured" }, 503);

  if (path === "" && request.method === "GET") {
    return (await signedIn(env, request)) ? html(DASHBOARD_HTML) : html(LOGIN_HTML);
  }

  if (path === "login" && request.method === "POST") {
    if (new URL(request.url).origin !== request.headers.get("Origin")) return json({ error: "forbidden" }, 403);
    const ip = await sha256("ip:" + (request.headers.get("CF-Connecting-IP") || "?"));
    if (!(await under(env, `login:${ip}`, 6, 3600)) || !(await under(env, "login:all", 40, 3600))) {
      return json({ error: "Too many tries. Wait an hour." }, 429);
    }
    let code = "";
    try {
      code = String((await request.json()).code || "").trim();
    } catch {}
    if (!env.STATS_CODE_HASH || !code || !sameHex(await sha256("rz-stats:" + code), env.STATS_CODE_HASH)) {
      return json({ error: "Wrong code." }, 401);
    }
    const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await env.STATS.put(`sess:${await sha256(token)}`, "1", { expirationTtl: SESSION_TTL });
    return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=${token}; Path=/stats; Max-Age=${SESSION_TTL}; HttpOnly; Secure; SameSite=Strict` });
  }

  if (path === "logout" && request.method === "POST") {
    const token = cookieOf(request, COOKIE);
    if (/^[0-9a-f]{64}$/.test(token)) await env.STATS.delete(`sess:${await sha256(token)}`);
    return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=; Path=/stats; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
  }

  if (path === "data" && request.method === "GET") {
    if (!(await signedIn(env, request))) return json({ error: "sign in" }, 401);
    const fresh = new URL(request.url).searchParams.has("fresh");
    return json(await buildData(env, { fresh }));
  }

  if (path === "push" && request.method === "POST") {
    const key = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!env.STATS_PUSH_HASH || !key || !sameHex(await sha256("rz-push:" + key), env.STATS_PUSH_HASH)) return json({ error: "forbidden" }, 403);
    const body = await request.text();
    if (body.length > MAX_SNAPSHOT) return json({ error: "too big" }, 413);
    try {
      JSON.parse(body);
    } catch {
      return json({ error: "bad json" }, 400);
    }
    await env.STATS.put("snapshot", body);
    return json({ ok: true, bytes: body.length });
  }

  return json({ error: "not found" }, 404);
}
