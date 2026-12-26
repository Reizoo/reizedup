const KEY = "total";
const SEEN_COOKIE = "seen=1";
const ONE_DAY = 60 * 60 * 24;
// Test addresses like <branch>.reizedup.pages.dev share the counter with the live site: they show it, but do not add to it.
const PREVIEW = /\.reizedup\.pages\.dev$/;

export async function onRequestPost({ request, env }) {
  let views = Number(await env.VIEWS.get(KEY)) || 0;
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };

  if (!hasSeenCookie(request) && !PREVIEW.test(new URL(request.url).hostname)) {
    views += 1;
    await env.VIEWS.put(KEY, String(views));
    headers["Set-Cookie"] = `${SEEN_COOKIE}; Max-Age=${ONE_DAY}; Path=/; Secure; HttpOnly; SameSite=Lax`;
  }

  return Response.json({ views }, { headers });
}

function hasSeenCookie(request) {
  const cookies = (request.headers.get("Cookie") || "").split(";").map((c) => c.trim());
  return cookies.includes(SEEN_COOKIE);
}
