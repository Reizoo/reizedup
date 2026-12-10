// Builds the dashboard data: goal progress, Stripe sales, manual income, outreach funnel,
// AI assistant spend and gift voucher sales. Every source is optional: a failing one shows
// as an error line on the page instead of breaking the rest.

export const GOAL = { usd: 3000, start: "2026-12-10", end: "2027-01-01", tz: "Europe/London" };
// Fixed rates, shown on the page. Change here if they drift a lot.
export const RATES = { usd: 1, gbp: 1.27, eur: 1.08 };
const API_CREDIT_USD = 100; // Anthropic promotional credit per month (Max plan)
const STRIPE_CACHE_SECONDS = 300;

const toUsd = (amount, currency) => amount * (RATES[String(currency || "usd").toLowerCase()] ?? 1);
const londonDate = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: GOAL.tz }).format(new Date(ms));
const startMs = () => Date.parse(`${GOAL.start}T00:00:00Z`);

export function category(name) {
  const n = String(name || "").toLowerCase();
  if (/voucher/.test(n)) return "Gift vouchers";
  if (/component|icon|kit|pack/.test(n)) return "Components";
  if (/template|store|bundle|theme/.test(n)) return "Templates";
  if (/setup|set-up|install|service|website|site|bot|assistant/.test(n)) return "Setup service";
  return "Other";
}

async function stripeGet(env, path) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${env.STRIPE_KEY}` } });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error?.message || `Stripe ${res.status}`);
  return j;
}

// Paid Checkout Sessions since the goal start, one row per line item.
async function stripeSales(env, fresh) {
  if (!env.STRIPE_KEY) return { error: "No Stripe key set" };
  if (!fresh) {
    const cached = await env.STATS.get("stripe-cache", { type: "json" });
    if (cached) return cached;
  }
  const since = Math.floor(startMs() / 1000);
  const rows = [];
  let after = "";
  for (let page = 0; page < 10; page++) {
    const j = await stripeGet(env, `checkout/sessions?limit=100&status=complete&created[gte]=${since}&expand[]=data.line_items${after ? `&starting_after=${after}` : ""}`);
    for (const s of j.data) {
      if (s.payment_status !== "paid") continue;
      const items = s.line_items?.data?.length ? s.line_items.data : [{ description: "Payment", amount_total: s.amount_total, quantity: 1 }];
      for (const li of items) {
        rows.push({ at: s.created * 1000, product: li.description || "Item", qty: li.quantity || 1, amount: (li.amount_total || 0) / 100, currency: s.currency });
      }
    }
    if (!j.has_more || !j.data.length) break;
    after = j.data[j.data.length - 1].id;
  }
  // Stripe fees since the goal start (balance transactions), for the costs tab.
  let fees = 0, feeCurrency = "gbp";
  try {
    let afterTx = "";
    for (let page = 0; page < 5; page++) {
      const t = await stripeGet(env, `balance_transactions?limit=100&created[gte]=${since}${afterTx ? `&starting_after=${afterTx}` : ""}`);
      for (const x of t.data) {
        fees += (x.fee || 0) / 100;
        feeCurrency = x.currency || feeCurrency;
      }
      if (!t.has_more || !t.data.length) break;
      afterTx = t.data[t.data.length - 1].id;
    }
  } catch {}
  let balance = null;
  try {
    const b = await stripeGet(env, "balance");
    balance = { available: b.available.map((x) => ({ amount: x.amount / 100, currency: x.currency })), pending: b.pending.map((x) => ({ amount: x.amount / 100, currency: x.currency })) };
  } catch {}
  const out = { rows, balance, fees, feeCurrency, fetchedAt: Date.now() };
  await env.STATS.put("stripe-cache", JSON.stringify(out), { expirationTtl: STRIPE_CACHE_SECONDS });
  return out;
}

async function assistantSpend(env) {
  if (!env.ASSISTANT_DB) return { error: "No assistant database" };
  const month = new Date().toISOString().slice(0, 7);
  const { results } = await env.ASSISTANT_DB.prepare("SELECT client, requests, cost_usd FROM usage WHERE month = ? ORDER BY cost_usd DESC").bind(month).all();
  const total = results.reduce((s, r) => s + r.cost_usd, 0);
  return { month, credit: API_CREDIT_USD, total, clients: results };
}

async function voucherSales(env) {
  if (!env.VOUCHERS_DB) return { error: "No vouchers database" };
  const shops = await env.VOUCHERS_DB.prepare("SELECT slug, name, status, stripe_mode FROM shops").all();
  const vouchers = await env.VOUCHERS_DB.prepare("SELECT shop_slug, amount, created_at FROM vouchers WHERE mode = 'live'").all();
  const ms = (t) => (t > 1e12 ? t : t * 1000);
  const since = startMs();
  const list = vouchers.results.filter((v) => ms(v.created_at) >= since);
  return {
    shopsLive: shops.results.filter((s) => s.status === "live").length,
    shopsTotal: shops.results.length,
    sold: list.length,
    valueGbp: list.reduce((s, v) => s + v.amount / 100, 0),
    note: "Voucher money goes to each shop's own Stripe; only the £49 setup fee is Yehor's (it shows under Stripe or manual income).",
  };
}

async function settle(fn) {
  try {
    return await fn();
  } catch (err) {
    return { error: String(err?.message || err).slice(0, 200) };
  }
}

export async function buildData(env, { fresh = false } = {}) {
  const now = Date.now();
  const today = londonDate(now);
  const weekAgo = now - 7 * 86400000;

  const [stripe, assistant, vouchers, snapshotRaw] = await Promise.all([
    settle(() => stripeSales(env, fresh)),
    settle(() => assistantSpend(env)),
    settle(() => voucherSales(env)),
    env.STATS.get("snapshot", { type: "json" }).catch(() => null),
  ]);
  const snapshot = snapshotRaw || {};

  // Stripe totals
  const sales = { todayUsd: 0, weekUsd: 0, totalUsd: 0, byCategory: {}, byProduct: {}, count: 0 };
  for (const r of stripe.rows || []) {
    const usd = toUsd(r.amount, r.currency);
    sales.totalUsd += usd;
    sales.count += r.qty;
    if (londonDate(r.at) === today) sales.todayUsd += usd;
    if (r.at >= weekAgo) sales.weekUsd += usd;
    const cat = category(r.product);
    sales.byCategory[cat] = (sales.byCategory[cat] || 0) + usd;
    const p = (sales.byProduct[r.product] ||= { category: cat, qty: 0, usd: 0 });
    p.qty += r.qty;
    p.usd += usd;
  }

  // Manual income since the goal start (tracker/income.json "entries", pushed in the snapshot)
  const entries = (snapshot.income?.entries || []).filter((e) => String(e.date || "") >= GOAL.start);
  const manual = { totalUsd: 0, todayUsd: 0, weekUsd: 0, entries: [] };
  for (const e of entries) {
    const usd = toUsd(Number(e.amount) || 0, e.currency || "gbp");
    manual.totalUsd += usd;
    if (e.date === today) manual.todayUsd += usd;
    if (Date.parse(e.date) >= weekAgo - 86400000) manual.weekUsd += usd;
    manual.entries.push({ ...e, usd });
  }

  const endMs = Date.parse(`${GOAL.end}T00:00:00Z`);
  const earned = sales.totalUsd + manual.totalUsd;
  return {
    goal: { ...GOAL, earnedUsd: earned, pct: Math.min(100, (earned / GOAL.usd) * 100), daysLeft: Math.max(0, Math.ceil((endMs - now) / 86400000)), neededPerDay: Math.max(0, (GOAL.usd - earned) / Math.max(1, Math.ceil((endMs - now) / 86400000))) },
    rates: RATES,
    today,
    totals: { todayUsd: sales.todayUsd + manual.todayUsd, weekUsd: sales.weekUsd + manual.weekUsd },
    stripe: stripe.error ? { error: stripe.error } : { ...sales, balance: stripe.balance, fetchedAt: stripe.fetchedAt, feesUsd: toUsd(stripe.fees || 0, stripe.feeCurrency), fees: stripe.fees || 0, feeCurrency: stripe.feeCurrency },
    manual: { ...manual, before: snapshot.income ? { total: snapshot.income.total, asOf: snapshot.income.asOf, byClient: snapshot.income.byClient } : null },
    funnel: snapshot.funnel || null,
    snapshotAt: snapshot.generatedAt || null,
    assistant,
    vouchers,
  };
}
