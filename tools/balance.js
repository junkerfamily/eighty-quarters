// Runs many games without a screen, to check the happy path is hard but reachable.  node tools/balance.js
require("../data.js"); require("../engine.js"); require("../news.js"); require("../wire.js");
const N = +process.argv[2] || 12, S = Sim;
const plans = {
  "hands off": () => {},
  "AI all out, nothing else": (w, s) => { if (s.dials.pace < 3) S.setDial(s, "pace", s.dials.pace + 1); },
  "random choices": (w, s) => { if (S.rnd(w) < .3) { const d = S.DIALS[Math.floor(S.rnd(w) * 8)].id, v = s.dials[d] + (S.rnd(w) < .7 ? 1 : -1); if (v >= 0 && v <= 3) S.setDial(s, d, v); } },
  "spend on everything": (w, s) => { for (const k of ["net","services","living","retrain","startups","week"]) if (s.dials[k] < 3) { S.setDial(s, k, s.dials[k] + 1); break; } },
  "retrain + dividend only": (w, s) => { for (const k of ["retrain","dividend"]) if (s.dials[k] < 3) { S.setDial(s, k, s.dials[k] + 1); break; } },
  "thoughtful": (w, s) => {
    const goal = w.t < 24 ? { retrain:2, dividend:2, services:1, startups:1 } : { retrain:3, dividend:3, services:3, startups:2, week:w.t > 40 ? 2 : 0, living:1 };
    for (const k in goal) if (s.dials[k] < goal[k]) { S.setDial(s, k, s.dials[k] + 1); break; } }
};
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
for (const p in plans) {
  const ends = [], by = {}, k = [0,0,0,0,0,0], m = { H:[], U:[], debt:[], pol:[], econ:[], maxU:[], gdp:[], poor:[] };
  for (const d of COUNTRIES) for (let i = 0; i < N; i++) {
    const w = S.newWorld(i * 7919 + 13, d.id), s = w.c[d.id]; let mu = 0;
    while (w.t < 80) { plans[p](w, s); Wire.turn(w); if (w.ask) Wire.answer(w, p === 'thoughtful' ? 1 : Math.floor(S.rnd(w) * 3)); mu = Math.max(mu, s.U - s.U0); }
    const r = S.promises(s); r.forEach((x, j) => k[j] += x.ok); const n = r.filter(x => x.ok).length; ends.push(n); (by[d.id] = by[d.id] || []).push(n);
    m.H.push(s.H - s.H0); m.U.push(s.U - s.U0); m.maxU.push(mu); m.debt.push(s.debt - d.debt); m.pol.push(s.pol - s.pol0); m.econ.push(s.econ - s.econ0); m.gdp.push(s.gdp / d.gdp); m.poor.push(S.sum(s.share.slice(0,3)) / S.sum(s.share0.slice(0,3)));
  }
  console.log("\n" + p + ": kept " + avg(ends).toFixed(2) + "/6, full happy path " + (100 * ends.filter(x => x === 6).length / ends.length).toFixed(0) + "%   each:", k.map(x => (100 * x / ends.length).toFixed(0) + "%").join(" "));
  console.log("  ", Object.entries(m).map(([a, b]) => a + " " + avg(b).toFixed(2)).join("  "));
  console.log("  ", Object.entries(by).map(([a, b]) => a + " " + avg(b).toFixed(1)).join(" "));
}
