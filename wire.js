// Picks the quarter's news and applies it. Everything here lands on the NEXT quarter.
(function (root) {
  const S = root.Sim, { rnd } = S, pick = (w, a) => a[Math.floor(rnd(w) * a.length)];
  const the = d => (["USA","GBR"].includes(d.id) ? "the " : "") + d.name;
  const fill = (t, d, o = {}) => t.replace(/\{(\w+)\}/g, (m, k) => k === "c" ? the(d) : k === "C" ? the(d).replace(/^t/, "T") : o[k] ?? m).replace(/States's/g, "States'");
  function round(n) { if (n < 10) return Math.max(2, Math.round(n)); const p = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; }
  const say = n => round(n).toLocaleString("en-US");
  const coName = w => pick(w, CO_NAMES.a) + " " + pick(w, CO_NAMES.b);

  function draw(w, list, key, test, gap) { // avoid repeats for a while
    const ok = list.map((x, i) => i).filter(i => (w.used[key + i] === undefined || w.t - w.used[key + i] >= gap) && (!list[i][2] || test(list[i][2])));
    if (!ok.length) return null; const i = pick(w, ok); w.used[key + i] = w.t; return list[i];
  }
  function company(w, d, s) {
    const heat = S.clamp(s.corp.layoffs / (s.pop * 1e6 * .46) / .004, .15, 1.6), seeds = .35 + .22 * s.dials.startups + .4 * s.D;
    const wt = { cut: .75 * heat, gain: .5, product: .5, spawn: seeds }; let x = rnd(w) * (wt.cut + wt.gain + wt.product + wt.spawn), kind;
    for (kind in wt) { x -= wt[kind]; if (x <= 0) break; }
    let t, tries = 0; do { t = pick(w, COMPANY[kind]); } while (w.used["co" + t[0]] !== undefined && w.t - w.used["co" + t[0]] < 8 && ++tries < 12);
    w.used["co" + t[0]] = w.t;
    const n = kind === "cut" ? Math.max(40, s.corp.layoffs * (.004 + .02 * rnd(w))) : Math.max(12, s.corp.hires * (.0006 + .003 * rnd(w)));
    const fx = { cut:{ jobs:-.8, growth:.5 }, gain:{ growth:.9 }, product:{ growth:.4, mood:.3, prices:.3 }, spawn:{ jobs:.8, growth:.2 } }[kind];
    return { kind, sector: t[1], text: fill(t[0], d, { co: coName(w), n: say(Math.min(n, 60000)), k: 3 + Math.floor(rnd(w) * 9) }), fx };
  }
  function turn(w) { // one full quarter: the economy moves, then the news comes in
    S.step(w);
    const items = [];
    if (rnd(w) < .42) { const h = draw(w, WORLD_NEWS, "w", f => f(w), 26); if (h) { for (const k in w.c) S.apply(w.c[k], h[1]); items.push({ kind:"world", text:h[0], fx:h[1] }); } }
    let else_ = null;
    for (const d of COUNTRIES) {
      const s = w.c[d.id], me = d.id === w.player;
      if (me) {
        for (let i = 0; i < 2; i++) { const c = company(w, d, s); S.apply(s, c.fx); items.unshift(c); }
        const n = rnd(w) < .3 ? 2 : 1;
        for (let i = 0; i < n; i++) { const h = draw(w, HEADLINES, "h", f => f(s, w), 22); if (h) { S.apply(s, h[1]); items.push({ kind:"home", text:fill(h[0], d), fx:h[1] }); } }
      } else if (rnd(w) < .5) {
        const ok = HEADLINES.filter(h => !h[2] || h[2](s, w)), h = pick(w, ok); S.apply(s, h[1]);
        if (!else_ || rnd(w) < .2) else_ = { kind:"away", text:fill(h[0], d), fx:h[1], flag:d.flag };
      }
    }
    if (else_ && rnd(w) < .5) items.push(else_);
    const me = w.c[w.player];
    for (const k of (me.keep || [])) { S.apply(me, k.fx); k.left--; } if (me.keep) me.keep = me.keep.filter(k => k.left > 0);
    w.log = w.log || []; if (w.log[0] && w.log[0].early) items.push(...w.log.shift().items); // headlines written before the first quarter
    w.log.push({ t: w.t - 1, corp: { ...me.corp }, items });
    // sometimes a decision lands on the desk
    w.ask = null; const gap = w.t - (w.lastAsk ?? -1);
    if (w.t < S.QUARTERS && gap >= 3 && rnd(w) < .42) {
      const ok = DILEMMAS.filter(q => (w.used["d" + q.id] === undefined) && q.when(me, w));
      if (ok.length) { const q = pick(w, ok); w.ask = q.id; w.used["d" + q.id] = w.t; w.lastAsk = w.t; }
    }
  }
  function canPick(w, i) { const x = DILEMMAS.find(q => q.id === w.ask).options[i][3] || {}; return w.c[w.player].goodwill >= -(x.goodwill || 0); }
  function answer(w, i) {
    const q = DILEMMAS.find(q => q.id === w.ask), o = q.options[i], x = o[3] || {}, s = w.c[w.player];
    S.apply(s, o[2]); if (x.debt) s.debt = Math.max(0, s.debt + x.debt); if (x.goodwill) s.goodwill = Math.max(0, s.goodwill + x.goodwill);
    if (x.keep) (s.keep = s.keep || []).push({ fx: x.kfx, left: x.keep });
    if (x.dial) s.dials[x.dial[0]] = S.clamp(s.dials[x.dial[0]] + x.dial[1], 0, 3);
    if (x.world) for (const k in w.c) if (k !== w.player) S.apply(w.c[k], x.world);
    w.ask = null; w.log[w.log.length - 1].items.push({ kind:"choice", text:`${q.title}. You chose: ${o[0].replace(/^./, c => c.toLowerCase())}`, fx:o[2] });
  }
  // six ready-made headlines the player has not run yet: three good, three bad. Uses Math.random so browsing never changes the game's luck.
  function ideas(w, seen = []) {
    const d = COUNTRIES.find(c => c.id === w.player), ran = new Set((w.log || []).flatMap(l => l.items.filter(i => i.kind === "yours").map(i => i.text)));
    const all = IDEAS.map(([t, topic, v, where]) => ({ text: fill(t, d), topic, v, where: where || "home" })).filter(x => !ran.has(x.text));
    return [1, -1].flatMap(sign => {
      const mix = all.filter(x => x.v * sign > 0).map(x => [seen.includes(x.text) ? 1 : 0, Math.random(), x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]), out = [];
      for (const x of mix) if (out.length < 3 && !out.some(o => o.topic === x.topic)) out.push(x); // three different subjects
      return out;
    });
  }
  // a headline picked or written by the player
  function write(w, { text, topic, tone, size, where }) {
    const fx = { [topic]: (tone === "good" ? 1 : -1) * size };
    if (where === "world") for (const k in w.c) S.apply(w.c[k], fx); else S.apply(w.c[w.player], fx);
    if (!w.log) w.log = []; if (!w.log.length) w.log.push({ t: 0, corp: null, items: [], early: true });
    w.log[w.log.length - 1].items.push({ kind:"yours", text, fx, where }); w.wrote = (w.wrote || 0) + 1;
  }
  root.Wire = { turn, answer, write, canPick, the, ideas };
})(typeof window !== "undefined" ? window : globalThis);
