// The simulation. No screen code here, so it can also be run in bulk (see tools/balance.js).
(function (root) {
  const COUNTRIES = root.COUNTRIES, GROUPS = root.GROUPS;
  const QUARTERS = 80, START_YEAR = 2027;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const dot = (a, b) => a.reduce((x, y, i) => x + y * b[i], 0);

  const DIALS = [
    { id:"pace",     name:"Pace of AI",         levels:["Careful","Steady","Fast","All out"], help:"Faster brings bigger gains, and bigger layoffs." },
    { id:"retrain",  name:"Job retraining",     levels:["Off","Some","Strong","For everyone"], help:"People who lose a job find the next one sooner." },
    { id:"net",      name:"Safety net",         levels:["Thin","Basic","Solid","Full income floor"], help:"A lost job hurts less. The costliest dial." },
    { id:"dividend", name:"AI dividend",        levels:["None","Small","Fair","Large"], help:"Shares AI profits with everyone. Raises money, slows AI a little." },
    { id:"services", name:"Health and schools", levels:["As now","Better","Much better","Best in class"], help:"Puts AI to work for patients and pupils. Pays off slowly." },
    { id:"startups", name:"New companies",      levels:["As now","Easier","Backed","Boom"], help:"More start-ups, so more new kinds of work." },
    { id:"living",   name:"Homes and energy",   levels:["As now","Some","Major","Huge build"], help:"Holds down the cost of living." },
    { id:"week",     name:"Shorter work week",  levels:["As now","36 hours","32 hours","28 hours"], help:"Spreads work and free time. Costly before AI is doing much." }
  ];
  const COST = { pace:0, retrain:.3, net:.8, dividend:0, services:.5, startups:.25, living:.5, week:0 }; // % of GDP a year, per level

  const EXPOSE  = [.45,.6,.75,.9,1.05,1.2,1.2,1,.5];      // who does work AI can do
  const REPLACE = [.62,.62,.6,.58,.54,.48,.38,.28,.15];   // ...and is replaced by it, not helped
  const CAPTURE = [.12,.2,.3,.42,.6,.85,1.35,1.9,2.7];    // share of AI gains with no policy
  const JOBLESS = [2.8,1.9,1.45,1.1,.85,.7,.5,.4,.3];
  const FEEL    = [-1.35,-.95,-.55,-.2,.2,.5,.8,1.05,1.3];
  const WIDTH   = [.6,.405,.223,.288,.405,.288,.405,.51,.9];
  const PINCH   = [1.5,1.4,1.2,1.1,1,.8,.5,.3,.2];
  const CLIMB   = [1,1,1,1,.8,.6,.3,.1,0];                // chance a new job also means a better-paid group

  // seeded random numbers, so a run can be replayed
  function rnd(w) { let t = (w.seed = (w.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const gauss = w => (rnd(w) + rnd(w) + rnd(w) + rnd(w) - 2) * 1.7;

  function cdf(z) { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2);
    const p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
  function inv(p) { let a = -6, b = 6; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; cdf(m) < p ? a = m : b = m; } return (a + b) / 2; }
  // headcount in each income band, from how unequal the country is
  function bands(gini) {
    const s = Math.SQRT2 * inv((1 + gini / 100) / 2);
    const x = GROUPS.map(g => Math.max(.003, (g.hi === Infinity ? 1 : cdf(Math.log(g.hi) / s)) - (g.lo === 0 ? 0 : cdf(Math.log(g.lo) / s))));
    const t = sum(x); return x.map(v => v / t);
  }
  function popAt(d, years) { // years since start of 2027
    const X = [-.5, 3.5, 8.5, 13.5, 20.5], Y = d.pop; let i = 0; while (i < 3 && years > X[i + 1]) i++;
    return Y[i] * Math.pow(Y[i + 1] / Y[i], (years - X[i]) / (X[i + 1] - X[i]));
  }

  function makeCountry(d) {
    const share = bands(d.gini + d.giniAdj);
    const off = FEEL.map(f => f * (d.h > 6 ? .9 : 1)), m = dot(share, off);
    const jl = dot(share, JOBLESS);
    const exposure = d.gdp > 42000 ? .6 : d.gdp > 13000 ? .42 : .32; // after IMF (2024): about 60% rich, 40% emerging, 26% poor
    const s = {
      id: d.id, pop: popAt(d, 0), popAdj: 1, popGrowth: (Math.pow(popAt(d, 1) / popAt(d, 0), 1) - 1) * 100,
      share, h: off.map(o => d.h + o - m), x: GROUPS.map(() => 0), u0: JOBLESS.map(j => Math.min(62, d.u * j / jl)),
      L: GROUPS.map(() => 0), scare: GROUPS.map(() => 0), ineq: 0, D: .1 + .1 * d.ready, exposure,
      gdp: d.gdp, rate: d.rate, lend: d.rate + d.spread, lend0: d.rate + d.spread, infl: 0, debt: d.debt, debt0: d.debt, goodwill: 5,
      dials: { pace: ["USA","CHN","KOR"].includes(d.id) ? 2 : 1, retrain: 0, net: d.net, dividend: 0, services: 0, startups: 0, living: 0, week: 0 },
      fx: { jobs: 0, prices: 0, mood: 0, calm: 0, growth: 0, poor: 0, middle: 0, upper: 0 }, svc: 0, liv: 0, corp: null
    };
    const uAvg = dot(share, s.u0); s.u0 = s.u0.map(u => u * d.u / uAvg); // keep the published average
    s.econ = s.econ0 = clamp(15 + d.u * .8 + d.rate * .7 + d.debt * .1, 10, 75);
    s.pol = s.pol0 = clamp(75 - 7 * d.h + .4 * (d.gini + d.giniAdj), 10, 80);
    s.dials0 = { ...s.dials }; s.share0 = [...s.share]; s.h0 = [...s.h]; s.H0 = d.h; s.H = d.h; s.U0 = s.U = d.u;
    s.well = s.well0 = wellbeing(s);
    return s;
  }
  // 0-100: happiness first, then work, calm and how the worst-off group feels
  function wellbeing(s) {
    return clamp(.5 * s.H * 10 + .15 * (100 - 2.2 * Math.min(40, s.U)) + .15 * (100 - s.econ) + .2 * s.h[0] * 10, 0, 100);
  }

  function newWorld(seed, player) {
    const w = { seed: seed | 0, seed0: seed | 0, t: 0, player, F: .19, mid: 0, speed: 0, c: {}, used: {}, hist: [] };
    w.mid = 30 + rnd(w) * 14; w.speed = .075 + rnd(w) * .03; // how fast AI itself moves differs from run to run
    COUNTRIES.forEach(d => w.c[d.id] = makeCountry(d));
    record(w); return w;
  }
  function record(w) {
    const f = {}; for (const k in w.c) { const s = w.c[k]; f[k] = { H: +s.H.toFixed(3), h: s.h.map(v => +v.toFixed(2)), share: s.share.map(v => +v.toFixed(4)), U: +s.U.toFixed(2), pol: +s.pol.toFixed(1), econ: +s.econ.toFixed(1), well: +s.well.toFixed(1), lend: +s.lend.toFixed(2), pop: +s.pop.toFixed(3) }; }
    w.hist.push(f);
  }

  const EFFECTS = ["jobs","prices","mood","calm","growth","poor","middle","upper"];
  // Every effect runs on one scale, -3 (bad) to +3 (good), and fades by half each quarter.
  function apply(s, fx) { for (const k of EFFECTS) if (fx[k]) s.fx[k] = clamp(s.fx[k] + fx[k], -6, 6); }

  function changeCost(s, id, to) { const d = to - s.dials[id]; if (!d) return 0; if (id === "pace") return 2 * Math.abs(d); if (d < 0) return -d;
    let k = 0; for (let l = s.dials[id] + 1; l <= to; l++) k += l + 1; return k; } // level 1 costs 2, level 2 costs 3, level 3 costs 4
  function setDial(s, id, to) { const k = changeCost(s, id, to); if (k > s.goodwill + 1e-9) return false; s.goodwill -= k; s.dials[id] = to; return true; }

  function stepCountry(w, d, s) {
    const L = s.dials, L0 = s.dials0, fx = s.fx, yrs = (w.t + 1) / 4;
    // --- AI spreads through the economy
    const pace = [.55, 1, 1.4, 1.85][L.pace];
    const want = clamp(w.F * (.72 + .3 * d.ready) * [.9, 1, 1.04, 1.08][L.pace] - s.D, 0, 1);
    const dD = Math.max(0, want * .075 * (.45 + d.ready) * pace * (1 - .05 * L.dividend) * (1 + .12 * gauss(w)));
    s.D += dD;
    // --- layoffs and rehiring
    const robots = Math.max(0, w.F - .42) * .75;
    let lost = 0, found = 0; const find = .13 * (1 - .5 * s.D) * (1 + .26 * L.retrain) * (1 + .12 * L.startups) * (1 + .07 * L.week) * (1 + .1 * fx.jobs) * (1 - clamp((s.econ - 55) / 120, 0, .25));
    const cut = [], back = [];
    for (let g = 0; g < 9; g++) {
      const e = s.exposure * (EXPOSE[g] + (g < 4 ? robots : 0));
      cut[g] = clamp(e * REPLACE[g] * dD * 1.95 * (1 - .1 * fx.jobs) * (1 - .05 * L.week), 0, .06);
      back[g] = s.x[g] * clamp(find, .03, .6);
      s.x[g] = clamp(s.x[g] + cut[g] - back[g], 0, .5);
      s.scare[g] += .3 * (cut[g] * 100 - s.scare[g]);
      lost += s.share[g] * cut[g]; found += s.share[g] * back[g];
    }
    // --- what AI adds, and who gets it
    const early = Math.max(0, .5 - s.D); // a short week costs output until AI carries more of the load
    const gain = dD * .5 * (1 + .05 * L.startups) + .0006 * L.startups + .0008 * fx.growth - .0011 * L.week * early * 2 - .12 * lost;
    const fair = clamp(.2 * L.dividend + .05 * (L.net - 1), 0, .75);
    const r = []; let up = 0, low = 0;
    for (let g = 0; g < 9; g++) {
      const cap = lerp(CAPTURE[g], 1.05, fair);
      r[g] = gain * cap - (cut[g] * .35) * (1 - .2 * L.net) + back[g] * .25
        + (g < 3 ? .0009 * (L.net - L0.net) : 0) + (g < 5 ? .0007 * s.liv : 0) + .0005 * s.svc
        - .0007 * PINCH[g] * s.infl - .0002 * PINCH[g] * Math.max(0, s.lend - d.spread - d.rate)
        + .0006 * fx[GROUPS[g].cls];
      s.L[g] = s.L[g] * .96 + r[g];
    }
    up = (r[6] + r[7] + r[8]) / 3; low = (r[0] + r[1] + r[2]) / 3;
    s.ineq = clamp(s.ineq * .985 + (up - low), -.5, 1.5);
    // --- people move between income groups
    // how many stand near the line between two groups; few do near the top, so it is hard to join the very rich
    const n = s.share.map(v => v), dens = s.share.map((v, g) => v / WIDTH[g]), edge = g => Math.sqrt(dens[g] * dens[g + 1]);
    for (let g = 0; g < 9; g++) {
      const climb = g < 8 ? Math.max(0, r[g]) * edge(g) * (g === 7 ? .4 : .8) : 0;
      const slip = g > 0 ? Math.max(0, -r[g]) * edge(g - 1) * .8 + cut[g] * .3 * (1 - .22 * L.net) * s.share[g] : 0;
      const rise = g < 8 ? back[g] * (.22 + .07 * L.retrain) * CLIMB[g] * s.share[g] : 0;
      n[g] -= climb + slip + rise; if (g < 8) n[g + 1] += climb + rise; if (g > 0) n[g - 1] += slip;
    }
    const tot = sum(n); s.share = n.map(v => Math.max(.001, v / tot));
    // --- prices, interest, public money
    const xs = dot(s.share, s.x) * 100;
    s.infl = s.infl * .7 + .3 * (.5 * gauss(w) - .12 * xs - 40 * dD * .6 + .12 * Math.max(0, spend(s) - 2.5)) - .22 * fx.prices - .04 * s.liv;
    s.infl = clamp(s.infl, -3, 12);
    const anchor = d.settle + (d.rate - d.settle) * Math.pow(.5, yrs / 3);
    const owed = Math.max(0, s.debt - d.debt - 10), risk = owed * .06;
    const target = Math.max(0, anchor + 1.2 * Math.max(-1.5, s.infl) - .22 * xs + risk);
    s.rate += .3 * (target - s.rate); s.lend = Math.max(.5, s.rate + d.spread);
    s.gdp *= 1 + d.trend / 400 + gain;
    s.debt = Math.max(0, s.debt * (1 - .7 * gain) + spend(s) / 4 + .05 * xs - .0);
    // --- slow-building public goods
    s.svc += .06 * (L.services * (.45 + s.D) - s.svc); s.liv += .07 * (L.living - s.liv);
    // --- pressure
    const U = dot(s.share, s.u0) ; const base = U + xs; const bias = d.u - dot(s.share0, s.u0);
    s.U = clamp(base + bias, .5, 70);
    const eT = s.econ0 + 4.2 * xs + 2.4 * Math.max(0, s.infl) + 1.1 * (s.lend - d.rate - d.spread) + .2 * (s.debt - d.debt) + .45 * owed - 500 * gain - 2.2 * s.liv - 1.2 * fx.growth;
    s.econ += .25 * (clamp(eT, 3, 97) - s.econ);
    // --- how each group feels
    const pShift = (s.pol - s.pol0);
    for (let g = 0; g < 9; g++) {
      const cls = GROUPS[g].cls;
      const t = s.h0[g] + 3.1 * s.L[g] - 6 * s.x[g] * (1 - .13 * L.net) - .42 * s.scare[g] * (1 - .1 * L.net - .1 * L.retrain)
        + .13 * s.svc * (g < 6 ? 1.1 : .7) + .055 * s.liv * PINCH[g] + (L.week * (.17 * s.D - .02)) * (g < 7 ? 1 : .3)
        + (g < 3 ? .07 : .02) * (L.net - L0.net) - (g > 6 ? .1 * L.dividend : 0)
        - .035 * PINCH[g] * Math.max(0, s.infl) - .03 * (g > 2 && g < 7 ? 1.3 : .7) * (s.lend - d.rate - d.spread)
        - (g < 6 ? .6 : .15) * s.ineq - .007 * pShift - .011 * (s.econ - s.econ0)
        + .12 * fx.mood + .14 * fx[cls];
      const lift = t - s.h0[g], aim = s.h0[g] + (lift > 0 ? lift * clamp((9.8 - s.h0[g]) / 3.2, .25, 1) : lift); // the happier you are, the harder it is to add more
      s.h[g] = clamp(s.h[g] + .2 * (aim - s.h[g]), .5, 9.8);
    }
    s.H = dot(s.share, s.h);
    const worst = Math.max(0, ...s.h.map((v, g) => s.h0[g] - v));
    const pT = s.pol0 - 11 * (s.H - s.H0) + 8 * worst + 12 * s.ineq + 1.5 * xs + .3 * (s.econ - s.econ0) - 2.5 * fx.calm;
    s.pol += .28 * (clamp(pT, 2, 98) - s.pol);
    s.goodwill = clamp(s.goodwill + clamp(.72 - (s.pol - 35) / 90 - .025 * programs(s), .15, 1), 0, 12);
    // --- headcount: the official projection, nudged by how life is going
    const before = s.pop; s.popAdj *= 1 + .00022 * (s.H - s.H0) + .00006 * s.svc - .000012 * Math.max(0, s.pol - 60);
    s.pop = popAt(d, yrs) * s.popAdj; s.popGrowth = (Math.pow(s.pop / before, 4) - 1) * 100;
    s.well = wellbeing(s);
    // --- the corporate report
    const workers = s.pop * 1e6 * .46, rich = clamp(d.gdp / 60000, .25, 1.2);
    s.corp = { layoffs: lost * workers, hires: found * workers + workers * .0011 * (1 + .5 * L.startups) * (1 + s.D),
      prod: gain * 100 + .5 * d.trend / 4, firms: s.pop * 1000 * rich * (1 + .22 * L.startups) * (.8 + .9 * s.D) * (1 + .05 * fx.growth) * (1 + .05 * gauss(w)),
      products: Math.max(1, Math.round((3 + 40 * Math.sqrt(s.pop * d.gdp / 3.1e7)) * (.5 + 22 * dD + s.D) * (1 + .1 * L.startups) * .55)) };
    for (const k of EFFECTS) fx[k] *= .5;
  }
  const programs = s => { let t = 0; for (const k in COST) if (k !== 'pace') t += Math.max(0, s.dials[k] - s.dials0[k]); return t; }
  // yearly spending above where the country began, % of GDP (the AI dividend pays some back)
  function spend(s) { let t = 0; for (const k in COST) t += COST[k] * (s.dials[k] - s.dials0[k]); return t - 1.5 * s.dials.dividend * s.D; }

  // Countries you don't lead make their own choices
  const LEAN = {
    social:   ["net","retrain","dividend","services","living","week"], market: ["startups","pace","retrain","services","startups","living"],
    balanced: ["retrain","services","startups","dividend","net","living"], state: ["pace","living","services","retrain","startups","net"]
  };
  function govern(w, d, s) {
    if (s.goodwill < 4.5 || rnd(w) > .3) return;
    const xs = s.U - s.U0; let pick;
    if (s.debt > d.debt + 30 && s.dials.living + s.dials.net > 0) { const k = s.dials.net > s.dials0.net ? "net" : "dividend"; setDial(s, k, k === "net" ? s.dials.net - 1 : Math.min(3, s.dials.dividend + 1)); return; }
    if (xs > 3 && s.dials.retrain < 2) pick = "retrain"; else if (s.pol > s.pol0 + 15 && s.dials.dividend < 2) pick = "dividend";
    else pick = LEAN[d.lean][Math.floor(rnd(w) * 6)];
    if (s.dials[pick] < (pick === "week" ? 1 : 2)) setDial(s, pick, s.dials[pick] + 1);
  }

  function step(w) {
    if (w.t >= QUARTERS) return;
    // the frontier of what AI can do: an S-curve, with luck
    const f = .12 + .85 / (1 + Math.exp(-w.speed * (w.t + 1 - w.mid))); w.F = Math.max(w.F, w.F + .5 * (f - w.F) + .004 * gauss(w));
    for (const d of COUNTRIES) { const s = w.c[d.id]; if (d.id !== w.player) govern(w, d, s); stepCountry(w, d, s); }
    w.t++; record(w);
  }

  // The happy path: six promises, judged at the end of 2046 and tracked all the way there
  function promises(s) {
    const worst = s.h.map((v, g) => v - s.h0[g]), low = Math.min(...worst), g = worst.indexOf(low);
    const poor = sum(s.share.slice(0, 3)), poor0 = sum(s.share0.slice(0, 3));
    return [
      { id:"happier", name:"People are happier", need:`Happiness of ${(s.H0 + 1).toFixed(1)} or more`, now:s.H.toFixed(1), ok: +s.H.toFixed(1) >= +(s.H0 + 1).toFixed(1) },
      { id:"nobody", name:"No group left behind", need:"All nine groups at least as happy as in 2027", now: low >= -.005 ? "All nine" : `${GROUPS[g].name} is down ${(-low).toFixed(1)}`, ok: low >= -.005 },
      { id:"poverty", name:"Fewer poor people", need:`Poor groups at ${Math.floor(poor0 * 67)}% of people or less`, now:`${(poor * 100).toFixed(0)}%`, ok: Math.round(poor * 100) <= Math.floor(poor0 * 67) },
      { id:"work", name:"Work for those who want it", need:`Unemployment of ${(s.U0 + 1).toFixed(1)}% or less`, now:`${s.U.toFixed(1)}%`, ok: +s.U.toFixed(1) <= +(s.U0 + 1).toFixed(1) },
      { id:"calm", name:"A calm country", need:`Political pressure of ${Math.round(s.pol0)} or less`, now:`${Math.round(s.pol)}`, ok: Math.round(s.pol) <= Math.round(s.pol0) },
      { id:"bills", name:"Bills paid", need:`Public debt of ${Math.round(s.debt0 + 25)}% of GDP or less`, now:`${Math.round(s.debt)}%`, ok: Math.round(s.debt) <= Math.round(s.debt0 + 25) }
    ];
  }
  const when = t => ({ year: START_YEAR + Math.floor(t / 4), q: t % 4 + 1 });
  root.Sim = { QUARTERS, START_YEAR, DIALS, COST, EFFECTS, newWorld, step, apply, setDial, changeCost, promises, spend, when, rnd, clamp, sum };
})(typeof window !== "undefined" ? window : globalThis);
