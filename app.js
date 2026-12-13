(function () {
  const $ = s => document.querySelector(s), S = Sim, KEY = "eighty-quarters-1";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const D = id => COUNTRIES.find(c => c.id === id), CLS = ["poor","middle","upper"], CN = { poor:"Poor", middle:"Middle", upper:"Upper" };
  let w = null, view = null, year = 0, timer = null, hot = -1, metric = "class";
  try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.hist && x.c) { w = x; view = w.player; year = Math.max(0, Math.floor((w.t - 1) / 4)); } } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(w)); } catch (e) {} };

  // ---- formatting
  const people = n => n >= 1e9 ? (n / 1e9).toFixed(2) + "bn" : n >= 1e7 ? (n / 1e6).toFixed(0) + "m" : n >= 1e6 ? (n / 1e6).toFixed(1) + "m" : n >= 1e4 ? Math.round(n / 1e3) + "k" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : Math.round(n) + "";
  const sgn = (v, n = 1, u = "") => { const r = +v.toFixed(n); return r === 0 ? "no change" : (r > 0 ? "+" : "−") + Math.abs(r).toFixed(n) + u; };
  const dir = (v, upGood, n = 1) => { const r = +v.toFixed(n); return r === 0 ? "soft" : (r > 0) === upGood ? "good" : "bad"; };
  const qName = t => { const q = S.when(t); return `Q${q.q} ${q.year}`; };
  // happiness colour: blue when low, grey around 5.5, gold when high
  const mix = (a, b, t) => "#" + [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t).toString(16).padStart(2, "0")).join("");
  const B = [67, 133, 196], G = [226, 231, 232], Y = [255, 176, 10];
  const heat = v => v < 5.5 ? mix(G, B, Math.min(1, (5.5 - v) / 2.7)) : mix(G, Y, Math.min(1, (v - 5.5) / 2.7));
  const WORD = { jobs:["more jobs","fewer jobs"], prices:["prices ease","prices rise"], mood:["mood lifts","mood sinks"], calm:["calmer","angrier"], growth:["growth up","growth slows"], poor:["poor gain","poor lose"], middle:["middle gains","middle loses"], upper:["upper gains","upper loses"] };
  const tags = fx => `<div class="tags">${Object.entries(fx || {}).filter(([, v]) => v).map(([k, v]) => `<span class="${v > 0 ? "good" : "bad"}">${(v > 0 ? "▲" : "▼").repeat(Math.min(3, Math.max(1, Math.round(Math.abs(v)))))} ${WORD[k][v > 0 ? 0 : 1]}</span>`).join("")}</div>`;
  function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); }

  // ---- start screen
  const EASE = { ARG:"Easier", NGA:"Easier", CAN:"Easier", EGY:"Easier", TUR:"Easier", BRA:"Easier", ZAF:"Harder", JPN:"Harder", IDN:"Harder", USA:"Harder", KOR:"Harder", SAU:"Harder" }; // from tools/balance.js
  function start() {
    stop(); $("#top").innerHTML = ""; $("#top").hidden = true;
    const conts = [...new Set(COUNTRIES.map(c => c.cont))];
    $("#main").innerHTML = `<div class="start"><h1>Eighty Quarters</h1>
      <p class="lead">AI is about to change work everywhere. Lead one country from 2027 to the end of 2046. Every quarter, companies cut jobs, launch products and start new firms, and headlines push people's lives up or down.</p>
      <p class="lead">Your people live in nine income groups. The happy path is bringing all nine along.</p>
      <h2 style="margin-top:34px">Choose your country</h2><p class="soft">The number is happiness today, out of 10. Easier and harder describe how tough the happy path is to reach from there.</p>
      <div class="conts">${conts.map(k => `<section><h3>${k}</h3>${COUNTRIES.filter(c => c.cont === k).map(c => `<button class="pick" data-pick="${c.id}"><span class="flag" aria-hidden="true">${c.flag}</span><b>${c.name}</b><span class="small soft">${EASE[c.id] || ""}</span><span class="chip" style="background:${heat(c.h)}">${c.h.toFixed(1)}</span></button>`).join("")}</section>`).join("")}</div></div>`;
    about();
  }
  function begin(id, seed) { w = S.newWorld(seed ?? Math.floor(Math.random() * 2 ** 31), id); w.log = []; view = id; year = 0; hot = -1; save(); render(); scrollTo(0, 0); }

  // ---- pieces
  function top() {
    const over = w.t >= S.QUARTERS; $("#top").hidden = false;
    $("#top").innerHTML = `<div class="bar"><div class="brand">Eighty Quarters</div><div class="now">${over ? "End of 2046" : qName(w.t)}</div>
      <div class="years" aria-hidden="true">${Array.from({ length: 20 }, (_, y) => `<i style="--f:${S.clamp((w.t - y * 4) * 25, 0, 100)}%"></i>`).join("")}${[0, 5, 10, 15].map(y => `<span style="grid-column:${y + 1}/span 5">${2027 + y}</span>`).join("")}</div>
      <a href="#w1">World grid</a><div class="ctl">${over ? `<button class="btn go" data-do="end">See how it ended</button><button class="btn" data-do="new">New game</button>` :
        `<button class="btn go" data-do="next" ${w.ask ? "disabled" : ""}>Next quarter</button><button class="btn" data-do="year" ${w.ask ? "disabled" : ""}>Finish year</button><button class="btn" data-do="play" ${w.ask ? "disabled" : ""}>${timer ? "Pause" : "Play"}</button>`}</div></div>`;
  }
  function dials() {
    const s = w.c[w.player], over = w.t >= S.QUARTERS;
    return `<section class="card" aria-label="Your choices"><div class="head"><h2>Your choices</h2><button class="link small" data-do="new">New game</button></div>
      <p class="small" style="margin-top:8px"><b>${s.goodwill.toFixed(1)} goodwill</b> to spend. It returns faster when the country is calm and you run fewer programs.</p>
      <div class="will" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--f:${S.clamp((s.goodwill - i) * 100, 0, 100)}%"></i>`).join("")}</div>
      <p class="small soft" style="margin-bottom:10px">Added spending: ${S.spend(s).toFixed(1)}% of GDP a year</p>
      ${S.DIALS.map(d => { const v = s.dials[d.id], c = S.COST[d.id]; return `<div class="dial"><div class="head"><h3>${d.name}</h3><span>${d.levels[v]}</span></div>
        <div class="steps" role="group" aria-label="${d.name}">${d.levels.map((l, i) => { const k = S.changeCost(s, d.id, i); return `<button data-dial="${d.id}" data-to="${i}" class="${i <= v ? "on" : k > s.goodwill ? "far" : ""}" aria-pressed="${i === v}" aria-label="${l}${i === v ? ", now" : `, costs ${k} goodwill`}" title="${l}${i === v ? "" : ` (${k} goodwill)`}" ${over ? "disabled" : ""}>${i === v ? "✓" : i < v ? "" : k}</button>`; }).join("")}</div>
        <p>${d.help}${c ? ` ${c}% of GDP a step.` : ""}</p></div>`; }).join("")}</section>`;
  }
  function fact(lab, val, ch, cls, meter) { return `<div class="fact"><span class="lab">${lab}</span><b>${val}</b>${meter !== undefined ? `<div class="meter"><i style="width:${meter}%"></i></div>` : ""}<span class="small ${cls}">${ch}</span></div>`; }
  function country() {
    const d = D(view), s = w.c[view], mine = view === w.player, tot = S.sum(s.share), P = s.pop * 1e6;
    const f0 = w.hist[0][view];
    const widthPc = s.share.map(v => v / tot * 100);
    return `<section class="card"><div class="title"><span class="flag" aria-hidden="true">${d.flag}</span><div><h1>${d.name}</h1>${mine ? `<span class="soft">You lead this country</span>` : `<button class="link" data-view="${w.player}">Back to ${D(w.player).name}</button>`}</div>
        <div class="hap"><b>${s.H.toFixed(1)}</b><div class="small">happiness out of 10<br><span class="${dir(s.H - s.H0, true)}">${sgn(s.H - s.H0)} since 2027</span></div></div></div>
      <div class="facts">
        ${fact("Population", people(P), (s.popGrowth >= 0 ? "growing " : "shrinking ") + Math.abs(s.popGrowth).toFixed(2) + "% a year", "soft")}
        ${fact("Prime lending rate", s.lend.toFixed(2) + "%", sgn(s.lend - s.lend0, 2, " pts"), "soft")}
        ${fact("Unemployment", s.U.toFixed(1) + "%", sgn(s.U - s.U0, 1, " pts"), dir(s.U - s.U0, false))}
        ${fact("Political pressure", Math.round(s.pol), sgn(s.pol - s.pol0, 0), dir(s.pol - s.pol0, false, 0), s.pol)}
        ${fact("Economic pressure", Math.round(s.econ), sgn(s.econ - s.econ0, 0), dir(s.econ - s.econ0, false, 0), s.econ)}
        ${fact("Overall well-being", Math.round(s.well), sgn(s.well - s.well0, 0), dir(s.well - s.well0, true, 0), s.well)}
      </div></section>
      <section class="card"><div class="head"><h2>The nine income groups</h2><span class="small soft">Wider means more people. Taller means happier. Black line: 2027.</span></div>
        <div class="sky">${GROUPS.map((g, i) => `<button data-g="${i}" style="--w:${widthPc[i].toFixed(2)};--h:${s.h[i] * 9}%;--h0:${s.h0[i] * 9}%" aria-label="${g.name}: ${people(P * s.share[i])} people, happiness ${s.h[i].toFixed(1)}, ${sgn(s.h[i] - s.h0[i])} since 2027" title="${g.name}: ${people(P * s.share[i])} people, happiness ${s.h[i].toFixed(1)}"><span class="fill" style="background:${heat(s.h[i])}"></span><span class="was"></span>${widthPc[i] > 5 ? `<span class="val cut">${s.h[i].toFixed(1)}</span>` : ""}</button>`).join("")}</div>
        <div class="cls">${CLS.map((k, i) => { const sh = S.sum(s.share.slice(i * 3, i * 3 + 3)), sh0 = S.sum(s.share0.slice(i * 3, i * 3 + 3)); return `<div style="--w:${sh * 100};--k:var(--${k})"><b>${CN[k]} ${(sh * 100).toFixed(0)}%</b>was ${(sh0 * 100).toFixed(0)}%</div>`; }).join("")}</div>
        <table class="gtab"><thead><tr><th>Group</th><th>People</th><th>Since 2027</th><th>Out of work</th><th>Happiness</th><th>Since 2027</th></tr></thead><tbody>
        ${GROUPS.map((g, i) => { const n = P * s.share[i], n0 = f0.pop * 1e6 * f0.share[i], dn = n - n0; return `<tr class="${hot === i ? "hot" : ""}"><td><b>${g.name}</b><span>${g.who}</span></td><td>${people(n)}</td><td class="soft">${Math.abs(dn) < 500 ? "no change" : (dn > 0 ? "+" : "−") + people(Math.abs(dn))}</td><td>${S.clamp(s.u0[i] + s.x[i] * 100, 0, 95).toFixed(1)}%</td><td><span class="chip" style="background:${heat(s.h[i])}">${s.h[i].toFixed(1)}</span></td><td class="${dir(s.h[i] - s.h0[i], true)}">${sgn(s.h[i] - s.h0[i])}</td></tr>`; }).join("")}</tbody></table></section>`;
  }
  function promises() {
    const r = S.promises(w.c[w.player]), n = r.filter(x => x.ok).length;
    return `<section class="card"><div class="head"><h2>The happy path</h2><span><b>${n} of 6</b> promises kept right now</span></div><p class="small soft" style="margin-top:4px">What counts is where you stand at the end of 2046. A dip on the way is normal.</p>
      <ul class="prom">${r.map(x => `<li class="${x.ok ? "ok" : ""}"><span class="mk" aria-label="${x.ok ? "Kept" : "Not yet"}">${x.ok ? "✓" : ""}</span><span><b>${x.name}</b><small>${x.need}</small></span><span class="v">${x.now}</span></li>`).join("")}</ul></section>`;
  }
  function ask() {
    if (!w.ask) return ""; const q = DILEMMAS.find(q => q.id === w.ask);
    return `<section class="card ask" aria-label="A decision"><h2>${q.title}</h2><p>${q.text}</p>${q.options.map((o, i) => { const x = o[3] || {}; const ex = [x.debt > 0 ? `costs ${x.debt}% of GDP` : x.debt < 0 ? `brings in ${-x.debt}% of GDP` : "", x.goodwill ? `uses ${-x.goodwill} goodwill` : ""].filter(Boolean).join(", "); return `<button class="opt" data-ans="${i}" ${Wire.canPick(w, i) ? "" : "disabled"}><b>${o[0]}</b><span class="small">${o[1]}${ex ? ` <i style="font-style:normal" class="soft">(${ex})</i>` : ""}</span></button>`; }).join("")}</section>`;
  }
  const SRC = { cut:"Company news", gain:"Company news", product:"New product", spawn:"New company", world:"World", home:"At home", choice:"Your decision", yours:"Your headline" };
  function news() {
    const maxY = Math.floor(Math.max(0, w.t - 1) / 4), qs = w.log.filter(l => Math.floor(l.t / 4) === year).reverse();
    const a = w.hist[year * 4], b = w.hist[Math.min(w.t, year * 4 + 4)], ch = b && a ? b[w.player].H - a[w.player].H : 0;
    return `<section class="card" aria-label="News"><div class="head"><h2>The news</h2><button class="link" data-do="write" ${w.t >= S.QUARTERS ? "hidden" : ""}>Pick or write a headline</button></div>
      <div class="yr" style="margin-top:10px"><button data-yr="-1" aria-label="Earlier year" ${year <= 0 ? "disabled" : ""}>‹</button><b>${2027 + year}</b><button data-yr="1" aria-label="Later year" ${year >= maxY ? "disabled" : ""}>›</button>${w.t ? `<span class="small ${dir(ch, true, 2)}" style="margin-left:auto">Happiness ${sgn(ch, 2)}</span>` : ""}</div>
      ${qs.length ? `<div class="qs">${qs.map(l => `<div class="qtr"><h3>${qName(l.t)}</h3>${l.corp ? `<dl><div><dt>Laid off by AI</dt><dd>${people(l.corp.layoffs)}</dd></div><div><dt>New jobs</dt><dd>${people(l.corp.hires)}</dd></div><div><dt>New companies</dt><dd>${people(l.corp.firms)}</dd></div><div><dt>New products</dt><dd>${l.corp.products}</dd></div><div><dt>Productivity</dt><dd>${sgn(l.corp.prod, 1, "%")}</dd></div></dl>` : ""}
        ${l.items.map(i => `<div class="it ${i.kind}"><span class="src">${i.kind === "away" ? `Elsewhere ${i.flag}` : SRC[i.kind] + (i.sector && !["New company"].includes(i.sector) ? `, ${i.sector.toLowerCase()}` : "") + (i.kind === "yours" && i.where === "world" ? ", worldwide" : "")}</span><p>${esc(i.text)}</p>${i.kind === "away" ? "" : tags(i.fx)}</div>`).join("")}</div>`).join("")}</div>
        <p class="small soft" style="margin-top:8px">Each story pushes on the next quarter, then fades.</p>` : `<p style="margin-top:14px">No news yet. Set your first choices, then press <b>Next quarter</b>.</p>`}</section>`;
  }
  function world() {
    const conts = [...new Set(COUNTRIES.map(c => c.cont))], m = v => `<span class="pb" aria-hidden="true"><i style="width:${v}%"></i></span>${Math.round(v)}`;
    return `<section class="card"><div class="head"><h2>The world</h2><span class="key"><span>Happiness 3</span><i style="background:linear-gradient(90deg,${heat(2.8)},${heat(5.5)},${heat(8.2)})"></i><span>8</span></span></div><p class="small soft">Select a country to look inside it.</p>
      <div class="scroll" tabindex="0" aria-label="World table"><table class="world"><thead><tr><th>Country</th><th>Population</th><th>Change a year</th><th>Lending rate</th><th>Political pressure</th><th>Economic pressure</th><th>Well-being</th><th>Happiness</th>${GROUPS.map(g => `<th class="h" style="text-align:center">${g.name}</th>`).join("")}</tr></thead><tbody>
      ${conts.map(k => { const cs = COUNTRIES.filter(c => c.cont === k), p = S.sum(cs.map(c => w.c[c.id].pop)), h = S.sum(cs.map(c => w.c[c.id].pop * w.c[c.id].H)) / p, h0 = S.sum(cs.map(c => w.hist[0][c.id].pop * w.hist[0][c.id].H)) / S.sum(cs.map(c => w.hist[0][c.id].pop));
        return `<tr class="ct"><td>${k}</td><td colspan="6"></td><td>${h.toFixed(1)}</td><td colspan="9" style="text-align:left"><span class="small ${dir(h - h0, true)}">${sgn(h - h0)} since 2027</span></td></tr>` + cs.map(c => { const s = w.c[c.id]; return `<tr class="${c.id === w.player ? "me" : ""}"><td><button class="nm" data-view="${c.id}">${c.flag} ${c.name}</button></td><td>${people(s.pop * 1e6)}</td><td>${(s.popGrowth >= 0 ? "+" : "−") + Math.abs(s.popGrowth).toFixed(2)}%</td><td>${s.lend.toFixed(1)}%</td><td>${m(s.pol)}</td><td>${m(s.econ)}</td><td>${m(s.well)}</td><td><b>${s.H.toFixed(1)}</b></td>${s.h.map((v, i) => `<td class="h"><span style="background:${heat(v)}" title="${GROUPS[i].name}: ${people(s.pop * 1e6 * s.share[i])} people">${v.toFixed(1)}</span></td>`).join("")}</tr>`; }).join(""); }).join("")}</tbody></table></div></section>`;
  }
  // ---- line chart
  const METRICS = { class:"Happiness by class", U:"Unemployment, %", pol:"Political pressure", econ:"Economic pressure", well:"Well-being", lend:"Prime lending rate, %" };
  function series() {
    const H = w.hist.map(h => h[view]);
    if (metric !== "class") return [{ name:METRICS[metric], color:"var(--ink)", v:H.map(x => x[metric]) }];
    return CLS.map((k, i) => ({ name:CN[k], color:`var(--${k})`, v:H.map(x => { const s = x.share.slice(i * 3, i * 3 + 3), h = x.h.slice(i * 3, i * 3 + 3); return s.reduce((a, b, j) => a + b * h[j], 0) / S.sum(s); }) }));
  }
  function chart() {
    const ss = series(), all = ss.flatMap(s => s.v), W = 760, Hh = 250, L = 34, R = 66, T = 10, Bm = 24; let lo = Math.min(...all), hi = Math.max(...all); const pad = Math.max(.5, (hi - lo) * .15); lo = Math.max(0, lo - pad); hi += pad;
    const raw = (hi - lo) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 5, 10].map(m => m * mag).find(x => x >= raw); lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st;
    const X = t => L + (W - L - R) * t / 80, Yy = v => T + (Hh - T - Bm) * (1 - (v - lo) / (hi - lo)); chart.g = { X, ss, W };
    let g = ""; for (let v = lo; v <= hi + 1e-9; v += st) g += `<line x1="${L}" x2="${W - R}" y1="${Yy(v)}" y2="${Yy(v)}" stroke="#dfe8ea"/><text x="${L - 6}" y="${Yy(v) + 4}" text-anchor="end">${+v.toFixed(2)}</text>`;
    for (const y of [0, 5, 10, 15, 20]) g += `<text x="${X(y * 4)}" y="${Hh - 5}" text-anchor="middle">${2027 + y}</text>`;
    const ends = ss.map(s => Yy(s.v[w.t])); for (const i of [1, 0]) if (ss.length > 1 && ends[i] - ends[i + 1] < 15) ends[i] = ends[i + 1] + 15;
    return `<section class="card"><div class="head"><h2>${D(view).name} over time</h2><label><span class="vh">Show</span><select id="metric">${Object.entries(METRICS).map(([k, v]) => `<option value="${k}" ${k === metric ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
      <div class="chart" id="chart"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${METRICS[metric]} from 2027 to now: ${ss.map(s => `${s.name} from ${s.v[0].toFixed(1)} to ${s.v[w.t].toFixed(1)}`).join("; ")}">${g}<line id="xh" y1="${T}" y2="${Hh - Bm}" stroke="#8fa3aa" visibility="hidden"/>
      ${ss.map((s, i) => `<polyline fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" points="${s.v.map((v, t) => X(t).toFixed(1) + "," + Yy(v).toFixed(1)).join(" ")}"/><circle cx="${X(w.t)}" cy="${Yy(s.v[w.t])}" r="4" fill="${s.color}" stroke="#fff" stroke-width="2"/><text x="${X(w.t) + 9}" y="${ends[i] + 4}" style="fill:var(--ink);font-weight:700">${ss.length > 1 ? s.name : s.v[w.t].toFixed(1)}</text>`).join("")}</svg><div class="tip" id="tip"></div></div></section>`;
  }
  function hover(e) {
    const el = e.target.closest && e.target.closest("#chart"), tip = $("#tip"), xh = $("#xh"); if (!tip) return; if (!el) { tip.style.display = "none"; xh.setAttribute("visibility", "hidden"); return; }
    const r = el.getBoundingClientRect(), g = chart.g, t = S.clamp(Math.round(((e.clientX - r.left) / r.width * g.W - g.X(0)) / (g.X(80) - g.X(0)) * 80), 0, w.t), x = g.X(t);
    xh.setAttribute("x1", x); xh.setAttribute("x2", x); xh.setAttribute("visibility", "visible");
    tip.style.display = "block"; tip.innerHTML = `<b>${t ? qName(t - 1) : "Start of 2027"}</b>${[...g.ss].reverse().map(s => `<br>${g.ss.length > 1 ? s.name + " " : ""}${s.v[t].toFixed(1)}`).join("")}`;
    const px = x / g.W * r.width; tip.style.left = (px > r.width * .6 ? px - tip.offsetWidth - 10 : px + 10) + "px";
  }
  function about() {
    $("#about").innerHTML = `<div class="in"><section><h2>How real is it?</h2><p>It is a game, not a forecast. Nobody knows what AI will do over 20 years. The starting numbers are real where they can be, the links between them follow published research in simplified form, and the strength of each link is a judgement call.</p><p>Every company and headline is invented. Any match with a real one is an accident.</p></section>
      <section><h2>Where the numbers come from</h2><ul><li>Population to 2046, income, unemployment and inequality: <a href="https://data.worldbank.org">World Bank</a></li><li>Happiness in 2025: <a href="https://worldhappiness.report">World Happiness Report</a></li><li>AI readiness and public debt: <a href="https://www.imf.org/external/datamapper/AI_PI@AIPI">IMF</a></li><li>Central bank rates, autumn 2026: <a href="https://data.bis.org/topics/CBPOL">BIS</a> and national banks</li></ul></section>
      <section><h2>What is estimated</h2><p>Happiness for each of the nine groups, starting political and economic pressure, and most prime lending rates (central bank rate plus a typical margin). Argentina has no official policy rate, so it uses the last one, from mid-2025. Egypt's is the latest reported. Saudi Arabia's inequality is an estimate.</p><p>Groups are set by income compared with the country's middle household: middle class is 0.75 to 2 times it, the OECD's definition. The lines rise with normal growth, so moving up means gaining more than usual.</p></section></div>`;
  }
  function render() {
    if (!w) return start(); if (!$(".board")) { $("#main").innerHTML = `<div class="board"><div class="col left"></div><div class="col mid"></div><div class="col news"></div></div><div class="wide" id="w1"></div>`; about(); }
    const f = document.activeElement, keep = f && f.dataset && Object.keys(f.dataset).length ? Object.entries(f.dataset).map(([k, v]) => `[data-${k}="${v}"]`).join("") : null;
    const sc = $(".scroll") ? $(".scroll").scrollLeft : 0;
    top(); $(".left").innerHTML = dials(); $(".mid").innerHTML = ask() + country() + promises(); $(".news").innerHTML = news(); $("#w1").innerHTML = world() + `<div style="height:16px"></div>` + chart(); $(".scroll").scrollLeft = sc;
    if (keep) { const e = $(keep); if (e) e.focus({ preventScroll: true }); }
  }

  // ---- actions
  function stop() { clearInterval(timer); timer = null; }
  function next() { if (w.t >= S.QUARTERS || w.ask) return; Wire.turn(w); year = Math.floor((w.t - 1) / 4); if (w.ask || w.t >= S.QUARTERS) stop(); save(); render(); if (w.ask) { toast("A decision needs you"); if (innerWidth < 1000) $(".ask").scrollIntoView({ block:"start", behavior:"smooth" }); } if (w.t >= S.QUARTERS) end(); }
  function openDlg(h) { const d = $("#dlg"); d.innerHTML = h; if (!d.open) d.showModal(); }
  function writeDlg() {
    stop(); top(); if (w.wroteAt === w.t) return toast("One headline a quarter. Move on, then run another.");
    const r = (n, o, c) => `<div class="opts">${o.map(([v, l]) => `<label><input type="radio" name="${n}" value="${v}" ${v === c ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>`;
    openDlg(`<form id="wf"><h2 id="dlg-t">Pick or write a headline</h2><p>It runs today and pushes on next quarter. Pick one below, or <button class="link" type="button" data-do="own">write your own</button>.</p>
      <div class="ideas" id="ideas"></div><button class="link" type="button" data-do="more">Show six others</button>
      <div class="f"><label for="ht">Your headline. Change the words or write your own.</label><input type="text" id="ht" maxlength="110" required autocomplete="off" placeholder="Type a headline, or pick one above"></div>
      <div class="f"><b>Is it good or bad news?</b>${r("tone", [["good","Good"],["bad","Bad"]], "good")}</div>
      <div class="f"><b>What does it affect?</b>${r("topic", [["jobs","Jobs"],["prices","Prices"],["mood","Mood"],["calm","Politics"],["growth","Business"],["poor","Poor"],["middle","Middle class"],["upper","Upper class"]], "mood")}</div>
      <div class="f"><b>How big?</b>${r("size", [["1","Small"],["2","Big"],["3","Huge"]], "2")}</div>
      <div class="f"><b>Where?</b>${r("where", [["home",D(w.player).name],["world","The whole world"]], "home")}</div>
      <div class="acts"><button class="btn go" type="submit">Publish</button><button class="btn" type="button" data-do="close">Cancel</button></div></form>`); seen = []; showIdeas();
  }
  let picks = [], seen = [];
  function showIdeas() {
    if (seen.length > 36) seen = []; picks = Wire.ideas(w, seen); seen.push(...picks.map(x => x.text));
    const row = (x, i) => `<button type="button" data-idea="${i}" aria-pressed="false"><b>${esc(x.text)}</b>${tags({ [x.topic]: x.v })}${x.where === "world" ? `<span class="small soft">Hits the whole world</span>` : ""}</button>`;
    $("#ideas").innerHTML = [["Good news", 1], ["Bad news", -1]].map(([n, g]) => `<div><h3>${n}</h3>${picks.map((x, i) => x.v * g > 0 ? row(x, i) : "").join("")}</div>`).join("");
  }
  function useIdea(i) { // fills in the form, so it can still be changed before it runs
    const x = picks[i], f = $("#wf").elements; $("#ht").value = x.text; f.tone.value = x.v > 0 ? "good" : "bad"; f.topic.value = x.topic; f.size.value = Math.abs(x.v); f.where.value = x.where;
    document.querySelectorAll("[data-idea]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.idea === i));
  }
  function end() {
    const s = w.c[w.player], r = S.promises(s), n = r.filter(x => x.ok).length, d = D(w.player);
    const [t, p] = n === 6 ? ["You found the happy path", "Every promise kept, for all nine groups. Few get here."] : n === 5 ? ["So close", "One promise short of the happy path."] : n >= 3 ? ["A mixed future", "Life got better for some, and harder for others."] : n >= 1 ? ["A hard road", "AI arrived, and too many people were left to cope alone."] : ["The road not to take", "None of the six promises held."];
    const rank = COUNTRIES.map(c => [c.id, w.c[c.id].H - w.c[c.id].H0]).sort((a, b) => b[1] - a[1]).findIndex(x => x[0] === w.player) + 1;
    const best = s.h.map((v, i) => [v - s.h0[i], i]).sort((a, b) => b[0] - a[0]);
    openDlg(`<h2 id="dlg-t">${t}</h2><p style="margin-top:6px">${p}</p><p style="margin-top:12px">Happiness in ${Wire.the(d)} went from ${s.H0.toFixed(1)} to <b>${s.H.toFixed(1)}</b>, the ${rank === 1 ? "biggest" : `number ${rank}`} gain among 20 countries. ${GROUPS[best[0][1]].name} gained the most (${sgn(best[0][0])}) and ${GROUPS[best[8][1]].name} the least (${sgn(best[8][0])}).${w.wrote ? ` You ran ${w.wrote} of the headlines yourself.` : ""}</p>
      <ul class="prom" style="grid-template-columns:1fr;margin-top:18px">${r.map(x => `<li class="${x.ok ? "ok" : ""}"><span class="mk" aria-label="${x.ok ? "Kept" : "Missed"}">${x.ok ? "✓" : "×"}</span><span><b>${x.name}</b><small>${x.need}</small></span><span class="v">${x.now}</span></li>`).join("")}</ul>
      <div class="acts"><button class="btn go" data-do="same">Try again, same luck</button><button class="btn" data-do="reset">New country</button><button class="btn" data-do="close">Look around</button></div>`);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const x = b.dataset;
    if (x.pick) return begin(x.pick);
    if (x.idea) return useIdea(+x.idea);
    if (x.dial) { const s = w.c[w.player], to = +x.to, k = S.changeCost(s, x.dial, to); if (!k) return; if (!S.setDial(s, x.dial, to)) return toast(`That needs ${k} goodwill. You have ${s.goodwill.toFixed(1)}.`); save(); return render(); }
    if (x.view) { view = x.view; hot = -1; render(); return $(".mid").scrollIntoView({ block: "start", behavior: "smooth" }); }
    if (x.g) { hot = hot === +x.g ? -1 : +x.g; return render(); }
    if (x.ans) { Wire.answer(w, +x.ans); save(); return render(); }
    if (x.yr) { year += +x.yr; return render(); }
    switch (x.do) {
      case "next": stop(); next(); break;
      case "year": stop(); do next(); while (w.t % 4 && !w.ask && w.t < S.QUARTERS); break;
      case "play": if (timer) stop(); else { next(); if (!w.ask && w.t < S.QUARTERS) timer = setInterval(next, 1900); } top(); break;
      case "write": writeDlg(); break;
      case "more": showIdeas(); break;
      case "own": $("#ht").focus(); $("#ht").scrollIntoView({ block:"center" }); break;
      case "end": end(); break;
      case "close": $("#dlg").close(); break;
      case "same": { const id = w.player, sd = w.seed0; $("#dlg").close(); begin(id, sd); break; }
      case "new": stop(); if (w.t === 0 || w.t >= S.QUARTERS) { reset(); break; } openDlg(`<h2 id="dlg-t">Leave this game?</h2><p style="margin-top:8px">You are in ${qName(w.t)}. Starting a new game erases it.</p><div class="acts"><button class="btn go" data-do="close">Keep playing</button><button class="btn" data-do="reset">New game</button></div>`); break;
      case "reset": if ($("#dlg").open) $("#dlg").close(); reset(); break;
    }
  });
  function reset() { stop(); w = null; try { localStorage.removeItem(KEY); } catch (e) {} start(); scrollTo(0, 0); }
  document.addEventListener("submit", e => { if (e.target.id !== "wf") return; e.preventDefault(); const f = new FormData(e.target), text = $("#ht").value.trim(); if (!text) return; Wire.write(w, { text, topic:f.get("topic"), tone:f.get("tone"), size:+f.get("size"), where:f.get("where") }); w.wroteAt = w.t; year = Math.floor(Math.max(0, w.t - 1) / 4); $("#dlg").close(); save(); render(); toast("Published. It lands next quarter."); });
  document.addEventListener("change", e => { if (e.target.id === "metric") { metric = e.target.value; render(); } });
  document.addEventListener("pointermove", hover);
  document.addEventListener("pointerdown", hover);
  render();
})();
