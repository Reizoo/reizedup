// HTML for /stats, served only by the Function: without a session only the sign-in page is reachable.

const HEAD = (title) => `<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#0b0b0c"><title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Inter:wght@400;500;700&display=swap">
<style>
:root{--bg:#0b0b0c;--card:rgba(12,12,14,.5);--card2:rgba(255,255,255,.035);--line:rgba(255,255,255,.12);--fg:#f2f2f2;--dim:#a3a3a3;--muted:#8a8a8a;--acc:#f2f2f2;--acc2:#cfcfcf;--bad:#e6e6e6;--mono:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;--sans:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
html{background:var(--bg)}body{background:transparent}html,body{color:var(--fg);font-family:var(--sans);-webkit-font-smoothing:antialiased}
body{min-height:100dvh;padding:max(16px,env(safe-area-inset-top)) 14px max(40px,env(safe-area-inset-bottom))}
body::before{content:"";position:fixed;inset:0;z-index:-2;background:url(/media/poster.jpg) center/cover;filter:grayscale(1) brightness(.55)}
body::after{content:"";position:fixed;inset:0;z-index:-1;background:radial-gradient(ellipse at center,rgba(0,0,0,.25) 0%,rgba(0,0,0,.75) 75%)}
main{max-width:620px;margin:0 auto;display:grid;gap:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:18px;backdrop-filter:blur(10px) saturate(.6);-webkit-backdrop-filter:blur(10px) saturate(.6);box-shadow:0 30px 80px rgba(0,0,0,.55)}
h1{font-size:13px;font-family:var(--mono);color:var(--dim);font-weight:500;letter-spacing:.04em}
h2{font-size:11.5px;font-family:var(--mono);color:var(--muted);font-weight:500;letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px}
.mono{font-family:var(--mono)}.dim{color:var(--dim)}.muted{color:var(--muted)}.bad{color:var(--bad)}
button,input,textarea{font:inherit;color:inherit}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:rgba(255,255,255,.08);color:var(--fg);border:1px solid rgba(255,255,255,.25);border-radius:14px;padding:12px 16px;font-weight:500;cursor:pointer;text-decoration:none;text-shadow:0 0 12px rgba(255,255,255,.3);transition:background .2s,border-color .2s}
.btn:hover{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.4)}
.btn:disabled{opacity:.5}
.ghost{background:rgba(255,255,255,.035);color:var(--dim);border:1px solid var(--line);border-radius:999px;padding:7px 12px;font-family:var(--mono);font-size:12px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.ghost:hover{color:#fff}
.field{width:100%;background:rgba(0,0,0,.35);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.field::placeholder{color:#5f5f62}
.field:focus{outline:none;border-color:rgba(255,255,255,.4)}
:focus-visible{outline:2px solid #fff;outline-offset:2px}
</style></head>`;

const BACK = `<a class="ghost" href="/plain/">← Назад</a>`;

export const LOGIN_HTML = `${HEAD("stats")}
<body><main style="min-height:85dvh;align-content:center;max-width:380px">
<div>${BACK}</div>
<div class="card" style="display:grid;gap:14px">
  <h1>reizedup / stats</h1>
  <p class="dim" style="font-size:14px;line-height:1.5">Код для входа придёт в Telegram от @yorkwebsites_bot. Там же будет кнопка, чтобы войти одним нажатием.</p>
  <button class="btn" id="send">Прислать код</button>
  <form id="f" style="display:grid;gap:10px">
    <input id="c" class="field mono" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 цифр" aria-label="Код из Telegram" style="font-size:20px;letter-spacing:.3em;text-align:center">
    <button class="btn">Войти</button>
  </form>
  <p id="m" class="mono" style="font-size:12px;min-height:1.2em"></p>
</div></main>
<script>
const m=document.getElementById("m"),say=(t,bad)=>{m.textContent=t;m.className="mono "+(bad?"bad":"dim")};
document.getElementById("send").onclick=async(e)=>{e.target.disabled=true;say("Отправляю…");
  const r=await fetch("/stats/send-code",{method:"POST"});const j=await r.json().catch(()=>({}));
  say(r.ok?"Код отправлен в Telegram. Действует 10 минут.":(j.error||"Ошибка"),!r.ok);setTimeout(()=>e.target.disabled=false,r.ok?20000:3000);
  if(r.ok)document.getElementById("c").focus();};
document.getElementById("f").onsubmit=async(e)=>{e.preventDefault();
  const r=await fetch("/stats/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:document.getElementById("c").value})});
  if(r.ok)location.reload();else say((await r.json().catch(()=>({}))).error||"Ошибка",true);};
</script></body></html>`;

export const LINK_HTML = (error) => `${HEAD("stats")}
<body><main style="min-height:85dvh;align-content:center;max-width:380px">
<div>${BACK}</div>
<div class="card" style="display:grid;gap:14px">
  <h1>reizedup / stats</h1>
  ${error ? `<p class="bad" style="font-size:14px">${error}</p><a class="btn" href="/stats">Запросить новый код</a>` : `<form method="post"><button class="btn" style="width:100%">Войти</button></form>`}
</div></main></body></html>`;

export const APP_HTML = `${HEAD("stats")}
<style>
.top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;position:sticky;top:0;z-index:5;padding:6px 0}
.tabs::-webkit-scrollbar{display:none}
.tabs button{flex:none;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);background:var(--card);border:1px solid var(--line);border-radius:999px;padding:8px 13px;font-size:13.5px;color:var(--dim);cursor:pointer;display:flex;gap:6px;align-items:center}
.tabs button[aria-selected=true]{background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.4);text-shadow:0 0 12px rgba(255,255,255,.35)}
.badge{background:#fff;color:#000;border-radius:99px;font-size:11px;font-weight:700;padding:1px 7px;font-family:var(--mono)}
.badge:empty{display:none}
.big{font-size:46px;font-weight:700;letter-spacing:-.02em;line-height:1;text-shadow:0 0 18px rgba(255,255,255,.3)}
.big small{font-size:18px;color:var(--muted);font-weight:500}
.bar{height:10px;background:rgba(255,255,255,.07);border-radius:99px;overflow:hidden;margin:14px 0 10px}
.bar i{display:block;height:100%;background:linear-gradient(90deg,#9a9a9a,#fff);border-radius:99px;box-shadow:0 0 14px rgba(255,255,255,.35)}
.row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line);font-size:14px}
.row:first-of-type{border-top:0}
.row b{font-family:var(--mono);font-weight:500;white-space:nowrap}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.stat{background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:10px;min-width:0}
.stat b{display:block;font-family:var(--mono);font-size:18px;overflow:hidden;text-overflow:ellipsis}
.stat span{font-size:11px;color:var(--muted);font-family:var(--mono)}
.camp{border-top:1px solid var(--line);padding:10px 0}.camp:first-of-type{border-top:0;padding-top:0}
.camp p{font-size:14px;margin-bottom:6px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chips span{font-family:var(--mono);font-size:12px;background:var(--card2);border:1px solid var(--line);border-radius:999px;padding:3px 9px;color:var(--dim)}
.chips span b{color:var(--fg);font-weight:500}
.task{display:grid;gap:10px}
.task h3{font-size:16px;font-weight:600;line-height:1.35}
.task .body{font-size:14px;line-height:1.55;color:#d6d6d6;white-space:pre-wrap;word-wrap:break-word}
.opts{display:flex;flex-wrap:wrap;gap:8px}
.opts button{background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:10px 14px;cursor:pointer;font-size:14px}
.opts button.main{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.4);font-weight:600}
.reply{display:flex;gap:8px}
.reply textarea{flex:1;min-height:44px;resize:vertical;background:rgba(0,0,0,.35);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px}
.reply button{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:12px;padding:0 14px;font-weight:600;cursor:pointer}
.tag{font-family:var(--mono);font-size:11px;color:var(--muted)}
.answer{font-size:14px;background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.empty{color:var(--muted);font-size:14px;text-align:center;padding:24px 0}
.foot{font-size:11px;color:var(--muted);font-family:var(--mono);text-align:center;line-height:1.6}
[hidden]{display:none!important}
</style>
<body><main>
  <div class="top">${BACK}<h1>reizedup / stats</h1><button class="ghost" id="lo">выйти</button></div>
  <nav class="tabs" role="tablist">
    <button role="tab" data-t="main" aria-selected="true">Главное</button>
    <button role="tab" data-t="tasks">Что сделать <span class="badge" id="badge"></span></button>
    <button role="tab" data-t="sales">Продажи</button>
    <button role="tab" data-t="outreach">Рассылка</button>
    <button role="tab" data-t="costs">Расходы</button>
  </nav>

  <section data-p="main">
    <div class="card" id="goal"><h2>цель</h2><p class="muted mono">загружаю…</p></div>
    <div class="card" id="todo-mini" style="margin-top:12px;cursor:pointer" hidden></div>
    <div class="card" id="manual" style="margin-top:12px"><h2>ручные доходы</h2></div>
  </section>
  <section data-p="tasks" hidden><div id="open"></div><h2 style="margin:18px 4px 10px">готово</h2><div id="done"></div></section>
  <section data-p="sales" hidden><div class="card" id="stripe"><h2>stripe · reizoo design</h2></div><div class="card" id="vouchers" style="margin-top:12px"><h2>подарочные сертификаты</h2></div></section>
  <section data-p="outreach" hidden><div class="card" id="funnel"><h2>рассылка</h2></div></section>
  <section data-p="costs" hidden><div class="card" id="ai"><h2>anthropic · ai ассистент</h2></div><div class="card" id="fees" style="margin-top:12px"><h2>комиссии stripe</h2></div></section>
  <p class="foot" id="foot"></p>
</main>
<script>
const $=(s)=>document.querySelector(s);
const esc=(s)=>String(s??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const usd=(n)=>"$"+(Math.round(n*100)/100).toLocaleString("en-US",{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
const err=(e)=>'<p class="bad mono" style="font-size:13px">'+esc(e)+'</p>';
const ago=(t)=>{if(!t)return"никогда";const m=Math.round((Date.now()-new Date(t).getTime())/60000);return m<1?"только что":m<60?m+" мин назад":m<1440?Math.round(m/60)+" ч назад":Math.round(m/1440)+" дн назад"};
const when=(t)=>new Date(t).toLocaleString("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
function sec(id,html){const el=$("#"+id);const h=el.querySelector("h2");el.innerHTML=(h?h.outerHTML:"")+html;}
async function get(u){const r=await fetch(u);if(r.status===401){location.reload();throw new Error("401")}return r.json();}

// ----- tabs -----
function show(t){document.querySelectorAll("[role=tab]").forEach((b)=>b.setAttribute("aria-selected",b.dataset.t===t));document.querySelectorAll("[data-p]").forEach((p)=>p.hidden=p.dataset.p!==t);if(location.hash!=="#"+t)history.replaceState(null,"","#"+t);}
document.querySelectorAll("[role=tab]").forEach((b)=>b.onclick=()=>show(b.dataset.t));
$("#todo-mini").onclick=()=>show("tasks");
const fromHash=()=>{const t=(location.hash||"#main").slice(1);show(document.querySelector('[data-t="'+t+'"]')?t:"main")};
fromHash();window.addEventListener("hashchange",fromHash);

// ----- tasks -----
let tasks=[];
function taskCard(t){
  const open=t.status==="open";
  let h='<div class="card task" data-id="'+t.id+'"><span class="tag">'+(t.kind==="action"?"сделать":"вопрос")+' · '+when(t.created)+'</span><h3>'+esc(t.title)+'</h3>'+(t.body?'<div class="body">'+esc(t.body)+'</div>':"");
  if(open){
    const opts=(t.options||[]).map((o,i)=>'<button data-a="'+esc(o)+'"'+(i===0?' class="main"':"")+'>'+esc(o)+'</button>').join("");
    h+=(t.kind==="action"?'<div class="opts"><button class="main" data-done="1">Сделал</button>'+opts+'</div>':(opts?'<div class="opts">'+opts+'</div>':""));
    h+='<form class="reply"><textarea placeholder="Свой ответ…" aria-label="Свой ответ"></textarea><button>→</button></form>';
  } else h+='<div class="answer">'+esc(t.answer)+' <span class="tag">· '+when(t.answered_at)+'</span></div>';
  return h+'</div>';
}
function renderTasks(){
  const open=tasks.filter((t)=>t.status==="open"),done=tasks.filter((t)=>t.status!=="open");
  $("#badge").textContent=open.length||"";
  $("#open").innerHTML=open.length?open.map(taskCard).join('<div style="height:12px"></div>'):'<div class="card empty">Сейчас ничего не нужно 🙂</div>';
  $("#done").innerHTML=done.length?done.slice(0,30).map(taskCard).join('<div style="height:12px"></div>'):'<p class="empty">Пока пусто</p>';
  const mini=$("#todo-mini");mini.hidden=!open.length;
  if(open.length)mini.innerHTML='<h2>что сделать</h2>'+open.slice(0,3).map((t)=>row(esc(t.title),"→")).join("")+(open.length>3?'<p class="muted mono" style="font-size:12px;margin-top:6px">и ещё '+(open.length-3)+'</p>':"");
  document.querySelectorAll("#open .task").forEach((card)=>{
    const id=card.dataset.id;
    const send=async(body,btn)=>{card.querySelectorAll("button").forEach((b)=>b.disabled=true);
      const r=await fetch("/stats/tasks/"+id,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if(r.ok)loadTasks();else{card.querySelectorAll("button").forEach((b)=>b.disabled=false);alert((await r.json().catch(()=>({}))).error||"Ошибка");}};
    card.querySelectorAll("[data-a]").forEach((b)=>b.onclick=()=>send({answer:b.dataset.a}));
    card.querySelectorAll("[data-done]").forEach((b)=>b.onclick=()=>send({done:true,answer:"Сделал"}));
    card.querySelector(".reply").onsubmit=(e)=>{e.preventDefault();const v=e.target.querySelector("textarea").value.trim();if(v)send({answer:v,done:false});};
  });
}
async function loadTasks(){tasks=(await get("/stats/tasks")).tasks;renderTasks();}

// ----- stats -----
async function loadData(fresh){
  const d=await get("/stats/data"+(fresh?"?fresh=1":""));const g=d.goal;
  sec("goal",'<div class="big">'+usd(g.earnedUsd)+' <small>/ '+usd(g.usd)+'</small></div><div class="bar"><i style="width:'+Math.max(1,g.pct).toFixed(1)+'%"></i></div>'+
   '<div class="grid3"><div class="stat"><b>'+g.daysLeft+'</b><span>дней осталось</span></div><div class="stat"><b>'+usd(d.totals.todayUsd)+'</b><span>сегодня</span></div><div class="stat"><b>'+usd(d.totals.weekUsd)+'</b><span>7 дней</span></div></div>'+
   '<p class="muted mono" style="font-size:12px;margin-top:10px">'+g.pct.toFixed(1)+'% · нужно '+usd(g.neededPerDay)+'/день · с '+g.start+' · £1 = $'+d.rates.gbp+', €1 = $'+d.rates.eur+'</p>');
  const m=d.manual;
  sec("manual",(m.entries.length?m.entries.map((e)=>row(esc(e.date)+' '+esc(e.source||"")+(e.note?' <span class="muted">'+esc(e.note)+'</span>':""),esc(e.amount)+' '+esc((e.currency||"gbp").toUpperCase()))).join("")+row("итого",usd(m.totalUsd)):'<p class="muted" style="font-size:14px">С '+g.start+' записей нет.</p>')+
    (m.before?'<p class="muted mono" style="font-size:12px;margin-top:10px">до цели: £'+esc(m.before.total)+' всего на '+esc(m.before.asOf)+' (не считается)</p>':""));
  const s=d.stripe;
  if(s.error){sec("stripe",err(s.error));sec("fees",err(s.error));}else{
    const cats=Object.entries(s.byCategory).sort((a,b)=>b[1]-a[1]).map(([k,v])=>row(esc(k),usd(v))).join("")||'<p class="muted" style="font-size:14px">С '+g.start+' оплат пока нет.</p>';
    const prods=Object.entries(s.byProduct).sort((a,b)=>b[1].usd-a[1].usd).slice(0,15).map(([k,v])=>row(esc(k)+' <span class="muted">×'+v.qty+'</span>',usd(v.usd))).join("");
    const bal=(s.balance?.available||[]).map((b)=>b.amount.toFixed(2)+" "+b.currency.toUpperCase()).join(", ");
    sec("stripe",'<div class="grid3" style="margin-bottom:10px"><div class="stat"><b>'+usd(s.todayUsd)+'</b><span>сегодня</span></div><div class="stat"><b>'+usd(s.weekUsd)+'</b><span>7 дней</span></div><div class="stat"><b>'+usd(s.totalUsd)+'</b><span>'+s.count+' продаж</span></div></div>'+cats+(prods?'<h2 style="margin-top:14px">по товарам</h2>'+prods:"")+
      '<p class="muted mono" style="font-size:12px;margin-top:10px">баланс: '+(bal||"–")+' · обновлено '+ago(s.fetchedAt)+' · <a href="#" id="rf" style="color:inherit">обновить</a></p>');
    sec("fees",row("с "+g.start,s.fees.toFixed(2)+" "+String(s.feeCurrency).toUpperCase()+" ≈ "+usd(s.feesUsd)));
    $("#rf").onclick=(e)=>{e.preventDefault();loadData(true)};}
  const v=d.vouchers;
  sec("vouchers",v.error?err(v.error):'<div class="grid3"><div class="stat"><b>'+v.shopsLive+'</b><span>магазинов live</span></div><div class="stat"><b>'+v.sold+'</b><span>продано</span></div><div class="stat"><b>£'+v.valueGbp.toFixed(0)+'</b><span>на сумму</span></div></div><p class="muted" style="font-size:12px;margin-top:8px">Деньги за сертификаты идут магазинам. Твои — только £49 за настройку.</p>');
  const f=d.funnel;
  sec("funnel",!f?'<p class="muted" style="font-size:14px">Снимка ещё нет: node tools/push-stats.mjs</p>':f.map((c)=>'<div class="camp"><p>'+esc(c.name)+'</p><div class="chips">'+c.stats.map((x)=>'<span>'+esc(x.label)+' <b>'+esc(x.value)+'</b></span>').join("")+'</div></div>').join("")+'<p class="muted mono" style="font-size:12px;margin-top:10px">снимок трекера: '+ago(d.snapshotAt)+'</p>');
  const a=d.assistant;
  sec("ai",a.error?err(a.error):'<div class="big" style="font-size:30px">'+usd(a.total)+' <small>/ '+usd(a.credit)+' кредит</small></div><div class="bar"><i style="width:'+Math.max(1,a.total/a.credit*100).toFixed(1)+'%;background:var(--acc2)"></i></div>'+a.clients.map((c)=>row(esc(c.client)+' <span class="muted">'+c.requests+' отв.</span>',"$"+c.cost_usd.toFixed(4))).join("")+'<p class="muted mono" style="font-size:12px;margin-top:8px">'+esc(a.month)+'</p>');
  $("#foot").textContent="обновлено "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
}
$("#lo").onclick=async()=>{await fetch("/stats/logout",{method:"POST"});location.href="/plain/"};
loadTasks().catch(()=>{});
loadData(false).catch((e)=>{$("#goal").innerHTML+=err(e.message)});
setInterval(()=>{if(!document.hidden)loadTasks().catch(()=>{})},60000);
</script></body></html>`;
