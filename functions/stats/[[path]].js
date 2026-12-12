// /stats: Yehor's private page: tasks and quick answers for the main Claude session, plus the
// $3,000-by-New-Year stats.
//
// Sign-in (cookie, 30 days):
//   POST /stats/send-code      sends a one-time 6-digit code (10 min, max 5 tries) and a one-tap link to
//                              Yehor's Telegram through @yorkwebsites_bot (yorkwebsites.uk/api/lead kind "html")
//   POST /stats/login          {code}
//   GET  /stats/l/<token>      one-tap link: a page with a "Войти" button (POST), so a link preview can't use it up
//   POST /stats/logout
// Signed in:
//   GET  /stats                the app (tabs)          GET  /stats/data     stats JSON
//   GET  /stats/tasks          tasks JSON              POST /stats/tasks/<id>  {answer, done?}
// For the main session (Authorization: Bearer <key>; the key comes from the encrypted secret store via the Freelance secret helper, alias stats-api-key):
//   POST /stats/api/tasks      {title, body, options[], kind}   -> {id}, pings Yehor in Telegram
//   GET  /stats/api/tasks?status=open|answered|all
//   GET  /stats/api/answers    answered, not yet read           POST /stats/api/answers/read {ids}
//   POST /stats/api/tasks/<id>/cancel
//   POST /stats/push           tracker snapshot (push key or API key)
//
// Secrets: ALERT_KEY (same as Freelance .env.local), STATS_API_HASH, STATS_PUSH_HASH, STRIPE_KEY.
// Storage: KV STATS (codes, sessions, counters, snapshot, Stripe cache), D1 DB (tasks).

import { LOGIN_HTML, LINK_HTML, APP_HTML } from "./_pages.js";
import { buildData } from "./_data.js";

const COOKIE = "rz_stats";
const SESSION_TTL = 30 * 24 * 3600;
const CODE_TTL = 600;
const MAX_TRIES = 5;
const SITE = "https://reizedup.cc";
const MAX_SNAPSHOT = 512 * 1024;

const HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
const html = (body, status = 200, extra = {}) => new Response(body, { status, headers: { ...HEADERS, "Content-Type": "text/html; charset=utf-8", ...extra } });
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, "Content-Type": "application/json", ...extra } });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function sameHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || !a) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const randomHex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const escapeHtml = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cookieOf = (request, name) => (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))?.[1] || "";
const sameOrigin = (request) => request.headers.get("Origin") === new URL(request.url).origin;

async function under(env, key, max, windowSec) {
  const k = `rl:${key}:${Math.floor(Date.now() / 1000 / windowSec)}`;
  const n = Number(await env.STATS.get(k)) || 0;
  if (n >= max) return false;
  await env.STATS.put(k, String(n + 1), { expirationTtl: Math.max(60, windowSec + 60) });
  return true;
}

async function signedIn(env, request) {
  const token = cookieOf(request, COOKIE);
  return /^[0-9a-f]{64}$/.test(token) && Boolean(await env.STATS.get(`sess:${await sha256(token)}`));
}

async function newSession(env) {
  const token = randomHex(32);
  await env.STATS.put(`sess:${await sha256(token)}`, String(Date.now()), { expirationTtl: SESSION_TTL });
  // Lax so that opening the page from a Telegram link keeps him signed in; every change is a same-origin POST.
  return `${COOKIE}=${token}; Path=/stats; Max-Age=${SESSION_TTL}; HttpOnly; Secure; SameSite=Lax`;
}

// Telegram through @yorkwebsites_bot: the bot token stays in the york-websites project.
async function telegram(env, htmlText, button) {
  if (!env.ALERT_KEY) return false;
  const res = await fetch("https://yorkwebsites.uk/api/lead", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Alert-Key": env.ALERT_KEY },
    body: JSON.stringify({ kind: "html", html: htmlText, button }),
  });
  return res.ok;
}

async function apiAuthed(env, request) {
  const key = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  return Boolean(key && env.STATS_API_HASH && sameHex(await sha256("rz-api:" + key), env.STATS_API_HASH));
}

const parseTask = (t) => ({ ...t, options: (() => { try { return JSON.parse(t.options); } catch { return []; } })() });

export async function onRequest(context) {
  const { request, env, params } = context;
  const parts = params.path || [];
  const path = parts.join("/");
  const method = request.method;
  if (!env.STATS || !env.DB) return json({ error: "not configured" }, 503);

  // ---------- sign-in ----------
  if (path === "" && method === "GET") return (await signedIn(env, request)) ? html(APP_HTML) : html(LOGIN_HTML);

  if (path === "send-code" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const ip = await sha256("ip:" + (request.headers.get("CF-Connecting-IP") || "?"));
    if (!(await under(env, `send:${ip}`, 5, 3600)) || !(await under(env, "send:all", 12, 3600))) return json({ error: "Слишком много кодов. Подожди час." }, 429);
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    const link = randomHex(32);
    await env.STATS.put("code", JSON.stringify({ hash: await sha256("code:" + code), tries: 0 }), { expirationTtl: CODE_TTL });
    await env.STATS.put(`link:${await sha256(link)}`, "1", { expirationTtl: CODE_TTL });
    const ok = await telegram(env, `🔐 Код для входа в статистику: <code>${code}</code>\nДействует 10 минут. Если это не ты, просто не трогай.`, { text: "Войти одним нажатием", url: `${SITE}/stats/l/${link}` });
    return ok ? json({ ok: true }) : json({ error: "Не получилось отправить в Telegram." }, 502);
  }

  if (path === "login" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const ip = await sha256("ip:" + (request.headers.get("CF-Connecting-IP") || "?"));
    if (!(await under(env, `login:${ip}`, 15, 3600))) return json({ error: "Слишком много попыток. Подожди час." }, 429);
    let code = "";
    try { code = String((await request.json()).code || "").replace(/\D/g, ""); } catch {}
    const saved = await env.STATS.get("code", { type: "json" });
    if (!saved) return json({ error: "Код истёк или уже использован. Запроси новый." }, 401);
    if (!/^\d{6}$/.test(code) || !sameHex(await sha256("code:" + code), saved.hash)) {
      saved.tries++;
      if (saved.tries >= MAX_TRIES) await env.STATS.delete("code");
      else await env.STATS.put("code", JSON.stringify(saved), { expirationTtl: CODE_TTL });
      return json({ error: saved.tries >= MAX_TRIES ? "Неверно 5 раз. Запроси новый код." : `Неверный код. Осталось попыток: ${MAX_TRIES - saved.tries}.` }, 401);
    }
    await env.STATS.delete("code");
    return json({ ok: true }, 200, { "Set-Cookie": await newSession(env) });
  }

  if (parts[0] === "l" && /^[0-9a-f]{64}$/.test(parts[1] || "")) {
    const key = `link:${await sha256(parts[1])}`;
    if (method === "GET") return html(LINK_HTML((await env.STATS.get(key)) ? "" : "Ссылка устарела или уже использована. Запроси новый код."));
    if (method === "POST") {
      if (!(await env.STATS.get(key))) return html(LINK_HTML("Ссылка устарела или уже использована. Запроси новый код."), 401);
      await env.STATS.delete(key);
      await env.STATS.delete("code");
      return new Response(null, { status: 303, headers: { ...HEADERS, Location: "/stats", "Set-Cookie": await newSession(env) } });
    }
  }

  if (path === "logout" && method === "POST") {
    const token = cookieOf(request, COOKIE);
    if (/^[0-9a-f]{64}$/.test(token)) await env.STATS.delete(`sess:${await sha256(token)}`);
    return json({ ok: true }, 200, { "Set-Cookie": `${COOKIE}=; Path=/stats; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
  }

  // ---------- main session API ----------
  if (parts[0] === "api" || path === "push") {
    const pushOk = path === "push" && (await (async () => {
      const key = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      return Boolean(key && env.STATS_PUSH_HASH && sameHex(await sha256("rz-push:" + key), env.STATS_PUSH_HASH));
    })());
    if (!pushOk && !(await apiAuthed(env, request))) return json({ error: "forbidden" }, 403);
    return api(context, parts, method);
  }

  // ---------- signed in ----------
  if (!(await signedIn(env, request))) return json({ error: "sign in" }, 401);

  if (path === "data" && method === "GET") return json(await buildData(env, { fresh: new URL(request.url).searchParams.has("fresh") }));

  if (path === "tasks" && method === "GET") {
    const { results } = await env.DB.prepare("SELECT id, created, title, body, options, kind, status, answer, answered_at FROM tasks WHERE status != 'cancelled' ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, COALESCE(answered_at, created) DESC LIMIT 200").all();
    return json({ tasks: results.map(parseTask) });
  }

  if (parts[0] === "tasks" && /^\d+$/.test(parts[1] || "") && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    let body = {};
    try { body = await request.json(); } catch {}
    const answer = String(body.answer || "").trim().slice(0, 2000);
    if (!answer && !body.done) return json({ error: "Пустой ответ" }, 400);
    const status = body.done ? "done" : "answered";
    const res = await env.DB.prepare("UPDATE tasks SET status = ?, answer = ?, answered_at = ?, read_at = NULL WHERE id = ? AND status != 'cancelled' RETURNING id")
      .bind(status, answer || "Сделал", Date.now(), Number(parts[1])).first();
    return res ? json({ ok: true }) : json({ error: "Нет такой задачи" }, 404);
  }

  return json({ error: "not found" }, 404);
}

async function api(context, parts, method) {
  const { request, env } = context;
  const db = env.DB;
  const path = parts.join("/");

  if (path === "push" && method === "POST") {
    const body = await request.text();
    if (body.length > MAX_SNAPSHOT) return json({ error: "too big" }, 413);
    try { JSON.parse(body); } catch { return json({ error: "bad json" }, 400); }
    await env.STATS.put("snapshot", body);
    return json({ ok: true, bytes: body.length });
  }

  if (path === "api/tasks" && method === "POST") {
    let t;
    try { t = await request.json(); } catch { return json({ error: "bad json" }, 400); }
    const title = String(t.title || "").trim().slice(0, 140);
    if (!title) return json({ error: "title is required" }, 400);
    const body = String(t.body || "").trim().slice(0, 4000);
    const options = (Array.isArray(t.options) ? t.options : String(t.options || "").split("|")).map((o) => String(o).trim().slice(0, 40)).filter(Boolean).slice(0, 6);
    const kind = t.kind === "action" ? "action" : "question";
    const row = await db.prepare("INSERT INTO tasks (created, title, body, options, kind) VALUES (?, ?, ?, ?, ?) RETURNING id").bind(Date.now(), title, body, JSON.stringify(options), kind).first();
    let pinged = false;
    if (t.notify !== false) {
      const preview = body.length > 300 ? body.slice(0, 300) + "…" : body;
      pinged = await telegram(env, `${kind === "action" ? "✅ Сделать" : "❓ Вопрос"}: <b>${escapeHtml(title)}</b>${preview ? "\n" + escapeHtml(preview) : ""}`, { text: "Ответить", url: `${SITE}/stats#tasks` });
    }
    return json({ ok: true, id: row.id, pinged });
  }

  if (path === "api/tasks" && method === "GET") {
    const status = new URL(request.url).searchParams.get("status") || "open";
    const q = status === "all" ? db.prepare("SELECT * FROM tasks ORDER BY id DESC LIMIT 200") : db.prepare("SELECT * FROM tasks WHERE status = ? ORDER BY id DESC LIMIT 200").bind(status);
    return json({ tasks: (await q.all()).results.map(parseTask) });
  }

  if (path === "api/answers" && method === "GET") {
    const { results } = await db.prepare("SELECT * FROM tasks WHERE answered_at IS NOT NULL AND read_at IS NULL AND status IN ('answered', 'done') ORDER BY answered_at").all();
    return json({ answers: results.map(parseTask) });
  }

  if (path === "api/answers/read" && method === "POST") {
    let ids = [];
    try { ids = (await request.json()).ids || []; } catch {}
    ids = ids.map(Number).filter(Number.isInteger).slice(0, 200);
    if (ids.length) await db.prepare(`UPDATE tasks SET read_at = ? WHERE id IN (${ids.map(() => "?").join(",")})`).bind(Date.now(), ...ids).run();
    return json({ ok: true, marked: ids.length });
  }

  if (parts[0] === "api" && parts[1] === "tasks" && /^\d+$/.test(parts[2] || "") && parts[3] === "cancel" && method === "POST") {
    await db.prepare("UPDATE tasks SET status = 'cancelled' WHERE id = ?").bind(Number(parts[2])).run();
    return json({ ok: true });
  }

  return json({ error: "not found" }, 404);
}
