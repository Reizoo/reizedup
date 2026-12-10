// HTML for /stats. Served by the Function only (not in public/), so nothing of the dashboard
// is reachable without a session except the login form.

const HEAD = (title) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#0b0b0c"><title>${title}</title>
<style>
:root{--bg:#0b0b0c;--card:#141416;--line:rgba(255,255,255,.09);--fg:#f2f2f2;--dim:#a3a3a3;--muted:#6f6f72;--acc:#c7f36b;--acc2:#7cc4ff;--bad:#ff7a7a;--mono:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;--sans:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:var(--bg);color:var(--fg);font-family:var(--sans);-webkit-font-smoothing:antialiased}
body{min-height:100dvh;padding:max(18px,env(safe-area-inset-top)) 16px 40px}
main{max-width:620px;margin:0 auto;display:grid;gap:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px}
h1{font-size:13px;font-family:var(--mono);color:var(--dim);font-weight:500;letter-spacing:.04em;text-transform:lowercase}
h2{font-size:12px;font-family:var(--mono);color:var(--muted);font-weight:500;letter-spacing:.06em;text-transform:uppercase;margin-bottom:10px}
.mono{font-family:var(--mono)}.dim{color:var(--dim)}.muted{color:var(--muted)}.bad{color:var(--bad)}
button,input{font:inherit;color:inherit}
</style></head>`;

export const LOGIN_HTML = `${HEAD("·")}
<body><main style="min-height:80dvh;align-content:center;max-width:360px">
<form id="f" class="card" style="display:grid;gap:12px">
  <h1>reizedup / stats</h1>
  <label class="muted mono" for="c" style="font-size:12px">code</label>
  <input id="c" type="password" autocomplete="current-password" required style="background:#0e0e10;border:1px solid var(--line);border-radius:12px;padding:12px 14px;font-family:var(--mono)">
  <button style="background:var(--fg);color:#000;border:0;border-radius:12px;padding:12px;font-weight:600;cursor:pointer">enter</button>
  <p id="m" class="bad mono" style="font-size:12px;min-height:1em"></p>
</form></main>
<script>
document.getElementById("f").onsubmit=async(e)=>{e.preventDefault();const m=document.getElementById("m");m.textContent="";
const r=await fetch("/stats/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:document.getElementById("c").value})});
if(r.ok)location.reload();else m.textContent=(await r.json().catch(()=>({}))).error||"error";};
</script></body></html>`;

export const DASHBOARD_HTML = `${HEAD("stats")}
<style>
.top{display:flex;justify-content:space-between;align-items:center}
.top button{background:none;border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:12px;font-family:var(--mono);color:var(--dim);cursor:pointer}
.big{font-size:44px;font-weight:700;letter-spacing:-.02em;line-height:1}
.big small{font-size:18px;color:var(--muted);font-weight:500}
.bar{height:10px;background:#1f1f22;border-radius:99px;overflow:hidden;margin:14px 0 10px}
.bar i{display:block;height:100%;background:linear-gradient(90deg,var(--acc),#8de06b);border-radius:99px}
.row{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--line);font-size:14px}
.row:first-of-type{border-top:0}
.row b{font-family:var(--mono);font-weight:500;white-space:nowrap}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.stat{background:#0f0f11;border:1px solid var(--line);border-radius:12px;padding:10px}
.stat b{display:block;font-family:var(--mono);font-size:18px}
.stat span{font-size:11px;color:var(--muted);font-family:var(--mono)}
.camp{border-top:1px solid var(--line);padding:10px 0}.camp:first-of-type{border-top:0;padding-top:0}
.camp p{font-size:14px;margin-bottom:6px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chips span{font-family:var(--mono);font-size:12px;background:#0f0f11;border:1px solid var(--line);border-radius:999px;padding:3px 9px;color:var(--dim)}
.chips span b{color:var(--fg);font-weight:500}
.foot{font-size:11px;color:var(--muted);font-family:var(--mono);text-align:center;line-height:1.6}
</style>
<body><main>
  <div class="top"><h1>reizedup / stats</h1><div><button id="rf">refresh</button> <button id="lo">log out</button></div></div>
  <section class="card" id="goal"><h2>goal</h2><p class="muted mono">loading…</p></section>
  <section class="card" id="stripe"><h2>stripe · reizoo design</h2></section>
  <section class="card" id="manual"><h2>manual income</h2></section>
  <section class="card" id="funnel"><h2>outreach</h2></section>
  <section class="card" id="ai"><h2>ai assistant · api spend</h2></section>
  <section class="card" id="vouchers"><h2>gift vouchers</h2></section>
  <p class="foot" id="foot"></p>
</main>
<script>
const $=(s)=>document.querySelector(s);
const esc=(s)=>String(s??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const usd=(n)=>"$"+(Math.round(n*100)/100).toLocaleString("en-US",{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
const err=(e)=>'<p class="bad mono" style="font-size:13px">'+esc(e)+'</p>';
const ago=(t)=>{if(!t)return"never";const m=Math.round((Date.now()-new Date(t).getTime())/60000);return m<60?m+" min ago":m<1440?Math.round(m/60)+" h ago":Math.round(m/1440)+" d ago"};
function sec(id,html){const el=$("#"+id);el.innerHTML=el.querySelector("h2").outerHTML+html;}
async function load(fresh){
  const r=await fetch("/stats/data"+(fresh?"?fresh=1":""));
  if(r.status===401){location.reload();return}
  const d=await r.json();const g=d.goal;
  sec("goal",'<div class="big">'+usd(g.earnedUsd)+' <small>/ '+usd(g.usd)+'</small></div><div class="bar"><i style="width:'+Math.max(1,g.pct).toFixed(1)+'%"></i></div>'+
   '<div class="grid3"><div class="stat"><b>'+g.daysLeft+'</b><span>days left</span></div><div class="stat"><b>'+usd(d.totals.todayUsd)+'</b><span>today</span></div><div class="stat"><b>'+usd(d.totals.weekUsd)+'</b><span>7 days</span></div></div>'+
   '<p class="muted mono" style="font-size:12px;margin-top:10px">'+g.pct.toFixed(1)+'% · need '+usd(g.neededPerDay)+'/day · since '+g.start+' · £1 = $'+d.rates.gbp+', €1 = $'+d.rates.eur+' (fixed)</p>');
  const s=d.stripe;
  if(s.error)sec("stripe",err(s.error));else{
    const cats=Object.entries(s.byCategory).sort((a,b)=>b[1]-a[1]).map(([k,v])=>row(esc(k),usd(v))).join("")||'<p class="muted" style="font-size:14px">No paid orders since '+g.start+' yet.</p>';
    const prods=Object.entries(s.byProduct).sort((a,b)=>b[1].usd-a[1].usd).slice(0,12).map(([k,v])=>row(esc(k)+' <span class="muted">×'+v.qty+'</span>',usd(v.usd))).join("");
    const bal=(s.balance?.available||[]).map((b)=>b.amount.toFixed(2)+" "+b.currency.toUpperCase()).join(", ");
    sec("stripe",'<div class="grid3" style="margin-bottom:10px"><div class="stat"><b>'+usd(s.todayUsd)+'</b><span>today</span></div><div class="stat"><b>'+usd(s.weekUsd)+'</b><span>7 days</span></div><div class="stat"><b>'+usd(s.totalUsd)+'</b><span>'+s.count+' sold</span></div></div>'+cats+(prods?'<h2 style="margin-top:14px">by product</h2>'+prods:"")+
      '<p class="muted mono" style="font-size:12px;margin-top:10px">balance: '+(bal||"–")+' · updated '+ago(s.fetchedAt)+'</p>');}
  const m=d.manual;
  sec("manual",(m.entries.length?m.entries.map((e)=>row(esc(e.date)+' '+esc(e.source||"")+(e.note?' <span class="muted">'+esc(e.note)+'</span>':""),esc(e.amount)+' '+esc((e.currency||"gbp").toUpperCase()))).join("")+row("total",usd(m.totalUsd)):'<p class="muted" style="font-size:14px">No entries since '+g.start+'. Add them to tracker/income.json "entries" and run push-stats.</p>')+
    (m.before?'<p class="muted mono" style="font-size:12px;margin-top:10px">before: £'+esc(m.before.total)+' total as of '+esc(m.before.asOf)+' (not counted)</p>':""));
  const f=d.funnel;
  sec("funnel",!f?'<p class="muted" style="font-size:14px">No snapshot yet. Run node tools/push-stats.mjs in Freelance.</p>':f.map((c)=>'<div class="camp"><p>'+esc(c.name)+'</p><div class="chips">'+c.stats.map((x)=>'<span>'+esc(x.label)+' <b>'+esc(x.value)+'</b></span>').join("")+'</div></div>').join(""));
  const a=d.assistant;
  sec("ai",a.error?err(a.error):'<div class="big" style="font-size:30px">'+usd(a.total)+' <small>/ '+usd(a.credit)+' credit</small></div><div class="bar"><i style="width:'+Math.max(1,a.total/a.credit*100).toFixed(1)+'%;background:var(--acc2)"></i></div>'+a.clients.map((c)=>row(esc(c.client)+' <span class="muted">'+c.requests+' answers</span>',"$"+c.cost_usd.toFixed(4))).join("")+'<p class="muted mono" style="font-size:12px;margin-top:8px">'+esc(a.month)+'</p>');
  const v=d.vouchers;
  sec("vouchers",v.error?err(v.error):'<div class="grid3"><div class="stat"><b>'+v.shopsLive+'</b><span>shops live</span></div><div class="stat"><b>'+v.sold+'</b><span>sold</span></div><div class="stat"><b>£'+v.valueGbp.toFixed(0)+'</b><span>value</span></div></div><p class="muted" style="font-size:12px;margin-top:8px">'+esc(v.note)+'</p>');
  $("#foot").textContent="tracker snapshot "+ago(d.snapshotAt)+" · "+new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
}
$("#rf").onclick=()=>load(true);
$("#lo").onclick=async()=>{await fetch("/stats/logout",{method:"POST"});location.reload()};
load(false).catch((e)=>{$("#goal").innerHTML+=err(e.message)});
</script></body></html>`;
