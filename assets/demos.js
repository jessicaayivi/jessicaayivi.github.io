/* Interactive demos. Each <div data-demo="name"> on a page is filled by the matching function below.
   Employer demos (levers, credit, cycle) run on made-up numbers. couriers and forecast use data.js. */
(() => {
  const css = v => `var(--${v})`;
  const wide = n => innerWidth < 600 ? 360 : n; // narrower drawing on phones, so chart labels stay readable
  const fmt = (n, d = 0) => n.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
  const sign = (n, d = 1) => (n > 0 ? "+" : n < 0 ? "−" : "") + fmt(Math.abs(n), d);
  const $ = (el, q) => el.querySelector(q);
  const path = pts => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  const slider = (id, label, min, max, step, val) =>
    `<div class="ctl"><label for="${id}">${label}<output id="${id}-o" for="${id}"></output></label>
     <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  const val = (el, id) => +$(el, "#" + id).value;
  const show = (el, id, text) => { $(el, `#${id}-o`).textContent = text; $(el, "#" + id).setAttribute("aria-valuetext", text); };
  const svg = (w, h, label, body) => `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
  const line = (x1, y1, x2, y2, c, extra = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${css(c)}" ${extra}/>`;

  /* ---------- Levers: a small revenue driver tree (made-up shop) ---------- */
  const VIS = [820, 760, 810, 840, 860, 830, 800, 780, 880, 940, 1180, 1020];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const BASE = { v: 0, c: 2.4, a: 92, r: 30 };
  function levers(el) {
    const full = el.dataset.size === "full";
    el.innerHTML = `
      <h2>${full ? "Try a what-if" : "Can this shop still reach its plan?"}</h2>
      <p class="tag">Move a lever. A made-up online shop, not employer data.</p>
      <div class="${full ? "demo-grid" : ""}"><div>
        ${slider("v", "Visitors", -15, 15, 1, 0)}
        ${slider("c", "Visitors who buy", 2, 2.8, 0.05, 2.4)}
        ${full ? slider("a", "Average basket", 80, 104, 1, 92) : ""}
        ${slider("r", "Value returned", 22, 38, 1, 30)}
        ${full ? slider("s", "Change starts in", 0, 11, 1, 0) : ""}
        ${full ? `<div class="presets"><button type="button" data-reset>Reset</button></div>` : ""}
      </div><div>
        <p class="say" aria-live="polite"></p>
        ${full ? `<div class="tree"></div>` : ""}
        <div class="out"></div>
        <div class="key"><span><i style="border-color:${css("signal")}"></i>Your scenario</span><span><i style="border-color:${css("soft")}"></i>Today's path</span><span><i style="border-color:${css("ink")};border-top-style:dashed"></i>Plan</span></div>
        ${full ? `<h3 style="margin:1.6rem 0 .6rem">Which single step is worth most?</h3><div class="sens"></div>` : ""}
      </div></div>`;
    const month = (i, s) => VIS[i] * (1 + s.v / 100) * s.c / 100 * s.a * (1 - s.r / 100) / 1000;
    const year = (s, from = 0) => VIS.reduce((t, _, i) => t + month(i, i >= from ? s : BASE), 0);
    const base = year(BASE), plan = base * 1.045;
    const draw = () => {
      const s = { v: val(el, "v"), c: val(el, "c"), a: full ? val(el, "a") : BASE.a, r: val(el, "r") };
      const from = full ? val(el, "s") : 0;
      show(el, "v", sign(s.v, 0) + "%"); show(el, "c", fmt(s.c, 2) + "%"); show(el, "r", s.r + "%");
      if (full) { show(el, "a", "€" + s.a); show(el, "s", MON[from]); }
      const total = year(s, from), gap = total / plan * 100 - 100;
      const parts = [["Visitors", Math.log(1 + s.v / 100)], ["Conversion", Math.log(s.c / BASE.c)], ["Basket size", Math.log(s.a / BASE.a)], ["Returns", Math.log((100 - s.r) / (100 - BASE.r))]];
      const top = parts.slice().sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0];
      const moved = Math.abs(top[1]) > 1e-6;
      $(el, ".say").innerHTML = `The year closes at <b class="num">€${fmt(total, 1)}M</b>, <span class="${gap >= 0 ? "up" : "down"}">${fmt(Math.abs(gap), 1)}% ${gap >= 0 ? "above" : "below"} plan</span>. ` +
        (moved ? `The biggest driver is the change in ${top[0].toLowerCase()}.` : "Nothing has changed yet, so the gap stays open.");
      const W = wide(560), H = full ? 250 : 210, L = 44, B = 24, lo = .5, max = 2.8;
      const X = i => L + i * (W - L - 8) / 11, Y = v => H - B - (v - lo) / (max - lo) * (H - B - 10);
      const p = [.5, 1, 1.5, 2, 2.5].map(v => line(L, Y(v), W, Y(v), "line") + `<text x="0" y="${Y(v) + 4}">€${fmt(v, 1)}M</text>`).join("");
      $(el, ".out").innerHTML = svg(W, H, `Monthly net sales, scenario against plan. Year total ${fmt(total, 1)} million euros.`, p +
        MON.map((m, i) => i % 2 ? "" : `<text x="${X(i)}" y="${H - 4}" text-anchor="middle">${m}</text>`).join("") +
        `<path d="${path(VIS.map((_, i) => [X(i), Y(month(i, BASE) * 1.045)]))}" fill="none" stroke="${css("ink")}" stroke-width="1.6" stroke-dasharray="5 4"/>` +
        `<path d="${path(VIS.map((_, i) => [X(i), Y(month(i, BASE))]))}" fill="none" stroke="${css("soft")}" stroke-width="1.6"/>` +
        `<path d="${path(VIS.map((_, i) => [X(i), Y(month(i, i >= from ? s : BASE))]))}" fill="none" stroke="${css("signal")}" stroke-width="3.2" stroke-linejoin="round"/>`);
      if (!full) return;
      $(el, ".tree").innerHTML = [["Visitors", fmt(VIS.reduce((a, b) => a + b) * (1 + s.v / 100) / 1000, 1) + "M"], ["× who buy", fmt(s.c, 2) + "%"], ["× basket", "€" + s.a], ["× kept", (100 - s.r) + "%"]].map(x => `<div>${x[0]}<b>${x[1]}</b></div>`).join("");
      const now = year(s, from), steps = [["1% more visitors", { v: (1 + s.v / 100) * 101 - 100 }], ["0.1 pt more visitors buy", { c: s.c + .1 }], ["€1 bigger basket", { a: s.a + 1 }], ["1 pt fewer returns", { r: s.r - 1 }]]
        .map(([n, d]) => [n, (year({ ...s, ...d }, from) - now) * 1000]).sort((x, y) => y[1] - x[1]);
      $(el, ".sens").innerHTML = svg(wide(560), 132, "Value of one step on each lever, in thousand euros", steps.map(([n, v], i) =>
        `<text class="lbl" x="0" y="${20 + i * 33}">${n}</text><rect x="190" y="${7 + i * 33}" width="${Math.max(2, v / steps[0][1] * (wide(560) - 280))}" height="18" rx="3" fill="${css(i ? "calm" : "signal")}"/><text x="${198 + v / steps[0][1] * (wide(560) - 280)}" y="${20 + i * 33}">+€${fmt(v)}k</text>`).join(""));
    };
    el.addEventListener("input", draw);
    const b = $(el, "[data-reset]");
    if (b) b.onclick = () => { ["v", "c", "a", "r"].forEach(k => $(el, "#" + k).value = BASE[k]); $(el, "#s").value = 0; draw(); };
    draw();
  }

  /* ---------- Couriers: results of the Brussels model ---------- */
  function couriers(el) {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    el.innerHTML = `<h2>Same couriers, better waiting spots</h2>
      <p class="tag">Results of my Brussels model on simulated orders. Not Uber data.</p>
      <div class="demo-grid"><div>
        <div class="ctl"><label for="d">Day</label><select id="d">${days.map((d, i) => `<option value="${i}"${i === 4 ? " selected" : ""}>${d}</option>`).join("")}</select></div>
        ${slider("h", "Hour", 10, 21, 1, 19)}
        <label class="check"><input type="checkbox" id="rain"> It is raining</label>
        <label class="check"><input type="checkbox" id="real"> Only 60% of couriers follow</label>
      </div><div><p class="say" aria-live="polite"></p><div class="out"></div>
        <div class="key"><span><i style="border-color:${css("soft")}"></i>Late orders today</span><span><i style="border-color:${css("signal")}"></i>After repositioning</span></div></div></div>`;
    const draw = () => {
      const d = val(el, "d"), h = val(el, "h"), r = $(el, "#rain").checked ? 1 : 0, k = $(el, "#real").checked ? 4 : 3;
      show(el, "h", h + ":00");
      const at = x => COURIERS[`${d}-${x}-${r}`], c = at(h), hs = Array.from({ length: 12 }, (_, i) => i + 10);
      const cut = (1 - c[k] / c[2]) * 100;
      $(el, ".say").innerHTML = `${days[d]} ${h}:00: suggest a new spot to <b>${c[5]} of ${c[1]} couriers</b> and late orders fall from ${fmt(c[2])} to ${fmt(c[k])}, <span class="up">${fmt(cut, 1)}% fewer</span>.`;
      const W = wide(600), H = 250, L = 34, B = 26, max = Math.ceil(Math.max(...hs.map(x => at(x)[2])) / 50) * 50;
      const X = x => L + (x - 10) * (W - L - 14) / 11, Y = v => H - B - v / max * (H - B - 14);
      const area = path(hs.map(x => [X(x), Y(at(x)[2])]).concat(hs.slice().reverse().map(x => [X(x), Y(at(x)[k])]))) + "Z";
      $(el, ".out").innerHTML = svg(W, H, `Late orders by hour on ${days[d]}, today and after repositioning`,
        [0, max / 2, max].map(v => line(L, Y(v), W, Y(v), "line") + `<text x="0" y="${Y(v) + 4}">${fmt(v)}</text>`).join("") +
        hs.map(x => x % 2 ? "" : `<text x="${X(x)}" y="${H - 5}" text-anchor="middle">${x}:00</text>`).join("") +
        `<path d="${area}" fill="${css("tint")}"/>` + line(X(h), 8, X(h), H - B, "ink", 'stroke-dasharray="3 4"') +
        `<path d="${path(hs.map(x => [X(x), Y(at(x)[2])]))}" fill="none" stroke="${css("soft")}" stroke-width="2.4"/><path d="${path(hs.map(x => [X(x), Y(at(x)[k])]))}" fill="none" stroke="${css("signal")}" stroke-width="3"/>` +
        `<circle cx="${X(h)}" cy="${Y(c[2])}" r="5" fill="${css("soft")}"/><circle cx="${X(h)}" cy="${Y(c[k])}" r="5" fill="${css("signal")}"/>`);
    };
    el.addEventListener("input", draw); draw();
  }

  /* ---------- Forecast: Olist plan for H2 2018 ---------- */
  function forecast(el) {
    const BF = 1.4375, NAMES = { WindowAverage: "3-month average", Naive: "Last month repeated", LagRegression: "Customer momentum", RWD: "Random walk + drift", Drivers: "Driver-based", ProphetKPI: "Prophet + KPIs", ProphetLead: "Prophet + lead signals", AutoETS: "AutoETS", AutoTheta: "AutoTheta", Prophet: "Prophet, daily" };
    let mode = "Base";
    el.innerHTML = `<h2>Set the plan for the second half of 2018</h2>
      <p class="tag">Real public data from Olist, a Brazilian marketplace. July and August are actuals.</p>
      <div class="presets" role="group" aria-label="Scenario">${["Downside", "Base", "Upside"].map(m => `<button type="button" data-m="${m}">${m}</button>`).join("")}</div>
      <div class="demo-grid"><div>
        ${slider("g", "Extra customer growth a month", -6, 6, 0.5, 0)}
        ${slider("p", "Extra order-value growth a month", -3, 3, 0.5, 0)}
        <label class="check"><input type="checkbox" id="bf" checked> Black Friday uplift</label>
      </div><div><p class="say" aria-live="polite"></p><div class="out"></div>
        <div class="key"><span><i style="border-color:${css("ink")}"></i>Actual</span><span><i style="border-color:${css("signal")}"></i>Your plan</span><span><i style="border-color:${css("soft")};border-top-style:dashed"></i>Base plan</span></div></div></div>
      <h3 style="margin:1.8rem 0 .3rem">Ten models, and the simplest one won</h3>
      <p class="soft" style="margin-bottom:.8rem">Average forecast error in the backtest, across the total and five markets. Lower is better.</p><div class="mods"></div>`;
    const proj = (m, g, p, bf) => [1, 2, 3, 4].map(t => OLIST.markets.reduce((s, k, i) => {
      const [a, b] = OLIST.params[m][i];
      return s + k.cust * k.opc * k.aov * Math.pow((1 + a) * (1 + g / 100), t) * Math.pow((1 + b) * (1 + p / 100), t);
    }, 0) * (t === 3 && bf ? BF : 1));
    const booked = OLIST.actual.slice(-2).reduce((s, x) => s + x[1], 0), tot = f => (booked + f.reduce((a, b) => a + b)) / 1e6;
    const draw = () => {
      const g = val(el, "g"), p = val(el, "p"), f = proj(mode, g, p, $(el, "#bf").checked), b = proj("Base", 0, 0, true);
      show(el, "g", sign(g) + "%"); show(el, "p", sign(p) + "%");
      el.querySelectorAll("[data-m]").forEach(x => x.setAttribute("aria-pressed", x.dataset.m === mode));
      const d = tot(f) - tot(b);
      $(el, ".say").innerHTML = `Plan on <b class="num">R$ ${fmt(tot(f), 2)}M</b>. ` + (Math.abs(d) < .005 ? "This is the plan I recommended: hold the current run rate and add Black Friday." : `That is <span class="${d > 0 ? "up" : "down"}">R$ ${fmt(Math.abs(d), 2)}M ${d > 0 ? "above" : "below"}</span> the plan I recommended.`);
      const A = OLIST.actual.map(x => x[1] / 1000), W = wide(600), H = 260, L = 44, B = 26, max = Math.max(1500, ...f.map(x => x / 1000)), n = 24;
      const X = i => L + i * (W - L - 10) / (n - 1), Y = v => H - B - v / max * (H - B - 12);
      const ser = q => [[X(19), Y(A[19])]].concat(q.map((v, i) => [X(20 + i), Y(v / 1000)]));
      $(el, ".out").innerHTML = svg(W, H, `Monthly revenue, actual and planned. Plan total ${fmt(tot(f), 2)} million reais.`,
        [0, 500, 1000, 1500].map(v => line(L, Y(v), W, Y(v), "line") + `<text x="0" y="${Y(v) + 4}">${v ? fmt(v) + "k" : "0"}</text>`).join("") +
        [[0, "Jan 2017"], [6, "Jul"], [12, "Jan 2018"], [18, "Jul"], [23, "Dec"]].map(([i, t]) => `<text x="${X(i)}" y="${H - 5}" text-anchor="${i === 0 ? "start" : i === 23 ? "end" : "middle"}">${t}</text>`).join("") +
        `<path d="${path(A.map((v, i) => [X(i), Y(v)]))}" fill="none" stroke="${css("ink")}" stroke-width="2.4"/><path d="${path(ser(b))}" fill="none" stroke="${css("soft")}" stroke-width="2" stroke-dasharray="5 4"/><path d="${path(ser(f))}" fill="none" stroke="${css("signal")}" stroke-width="3.2" stroke-linejoin="round"/>`);
    };
    const cap = .26;
    $(el, ".mods").innerHTML = svg(wide(600), 10 * 27, "Backtest error by model", OLIST.models.map(([m, e], i) => {
      const w = Math.min(e, cap) / cap * (wide(600) - 260);
      return `<text class="lbl" x="0" y="${17 + i * 27}">${NAMES[m]}</text><rect x="170" y="${4 + i * 27}" width="${w}" height="17" rx="3" fill="${css(i ? "calm" : "signal")}"/><text x="${178 + w}" y="${17 + i * 27}">${fmt(e * 100, 1)}%${e > cap ? " (cut)" : ""}</text>`;
    }).join(""));
    el.addEventListener("input", draw);
    el.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mode = b.dataset.m; $(el, "#g").value = 0; $(el, "#p").value = 0; $(el, "#bf").checked = true; draw(); });
    draw();
  }

  /* ---------- Credit: who gets a higher line, then an A/B test (made-up accounts) ---------- */
  function credit(el) {
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const acc = Array.from({ length: 220 }, () => { const r = .4 + 11.6 * Math.pow(rnd(), 1.7), u = .12 + .86 * rnd(), l = 1 + 15 * Math.pow(rnd(), 2); return { r, u, l }; });
    const use = a => a.u > .5, YIELD = .06;
    const score = (cut, up) => acc.reduce((s, a) => { if (a.r <= cut && use(a)) { const e = a.l * up * a.u; s.n++; s.buy += e * 2; s.loss += e * a.r / 100; s.rev += e * YIELD; } return s; }, { n: 0, buy: 0, loss: 0, rev: 0 });
    const baseBuy = acc.reduce((s, a) => s + a.l * a.u * 2, 0);
    el.innerHTML = `<h2>Raise the right credit lines, then prove it</h2>
      <p class="tag">220 made-up business accounts and a simplified rule. It shows the thinking, not Amazon's method or data.</p>
      <div class="demo-grid"><div>
        ${slider("cut", "Highest risk accepted", 1, 12, 0.5, 9)}
        ${slider("up", "Raise lines by", 10, 60, 5, 30)}
      </div><div><p class="say" aria-live="polite"></p><div class="out"></div>
        <div class="key"><span><i class="dot" style="background:${css("signal")}"></i>Line raised</span><span><i class="dot" style="background:${css("soft")};opacity:.45"></i>Line unchanged</span><span>Bigger dot, bigger line</span></div></div></div>
      <h3 style="margin:1.8rem 0 .3rem">Now test it before rolling out</h3>
      <p class="soft" style="margin-bottom:.9rem">Half the accounts get the new rule, half keep the old one. Small groups give noisy answers: run it a few times and see.</p>
      <div class="demo-grid"><div>${slider("n", "Accounts per group", 100, 6000, 100, 300)}<button class="btn" type="button" data-run>Run the test</button></div>
      <div><p class="say test" aria-live="polite">Choose a group size and run the test.</p><div class="ci"></div></div></div>`;
    let best = 0, bv = -1; for (let c = 1; c <= 12; c += .5) { const s = score(c, .3), v = s.rev - s.loss; if (v > bv) { bv = v; best = c; } }
    const draw = () => {
      const cut = val(el, "cut"), up = val(el, "up") / 100, s = score(cut, up), net = s.rev - s.loss, top = score(best, up), max = top.rev - top.loss;
      show(el, "cut", fmt(cut, 1) + "%"); show(el, "up", fmt(up * 100) + "%");
      const share = max ? net / max * 100 : 0;
      $(el, ".say").innerHTML = `<b>${s.n} accounts</b> get a higher line. Extra income €${fmt(s.rev, 1)}k, expected losses €${fmt(s.loss, 1)}k, so you keep <span class="${share > 97 ? "up" : "down"}">€${fmt(net, 1)}k</span>. ` +
        (share > 97 ? "That is about as good as this rule gets." : cut > best ? "The riskiest accounts cost more than they bring in." : "Safe accounts that need more credit are still waiting.");
      const W = wide(600), H = 260, L = 44, B = 40, X = r => L + r / 12.4 * (W - L - 8), Y = u => H - B - u * (H - B - 10);
      $(el, ".out").innerHTML = svg(W, H, `${s.n} of 220 accounts get a higher credit line`,
        `<rect x="${L}" y="${Y(1)}" width="${X(cut) - L}" height="${Y(.5) - Y(1)}" fill="${css("tint")}"/>` + [0, .5, 1].map(v => line(L, Y(v), W, Y(v), "line") + `<text x="0" y="${Y(v) + 4}">${v * 100}%</text>`).join("") +
        [0, 3, 6, 9, 12].map(v => `<text x="${X(v)}" y="${H - 22}" text-anchor="middle">${v}%</text>`).join("") + `<text x="${W}" y="${H - 4}" text-anchor="end">Risk of not paying back</text><text x="0" y="${H - 4}">Up: share of line used</text>` +
        acc.map(a => { const on = a.r <= cut && use(a); return `<circle cx="${X(a.r).toFixed(1)}" cy="${Y(a.u).toFixed(1)}" r="${(2.4 + Math.sqrt(a.l) * 1.25).toFixed(1)}" fill="${css(on ? "signal" : "soft")}" opacity="${on ? .85 : .35}"/>`; }).join(""));
      show(el, "n", fmt(val(el, "n")));
    };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283185 * Math.random());
    $(el, "[data-run]").onclick = () => {
      const s = score(val(el, "cut"), val(el, "up") / 100), n = val(el, "n"), truth = s.buy / baseBuy * 100, se = 120 * Math.sqrt(2 / n), got = truth + gauss() * se, lo = got - 1.96 * se, hi = got + 1.96 * se;
      $(el, ".test").innerHTML = `Purchases in the test group were <b>${sign(got)}%</b> against control (95% range ${sign(lo)}% to ${sign(hi)}%). ` + (lo > 0 ? `<span class="up">Clear enough to roll out, while watching losses.</span>` : hi < 0 ? `<span class="down">Stop: it looks harmful.</span>` : `<span class="down">Too noisy to decide. Test more accounts.</span>`);
      const W = wide(600), R = Math.max(30, Math.abs(lo), Math.abs(hi)) * 1.08, X = v => W / 2 + v / R * (W / 2 - 10);
      $(el, ".ci").innerHTML = svg(W, 76, "Estimated effect with its 95% range", line(10, 32, W - 10, 32, "line") + line(X(0), 10, X(0), 52, "ink", 'stroke-dasharray="3 4"') + `<text x="${X(0)}" y="70" text-anchor="middle">No effect</text>` +
        `<line x1="${X(lo)}" x2="${X(hi)}" y1="32" y2="32" stroke="${css(lo > 0 ? "calm" : "signal")}" stroke-width="7" stroke-linecap="round"/><circle cx="${X(got)}" cy="32" r="8" fill="${css("ink")}"/>`);
    };
    el.addEventListener("input", draw); draw();
  }

  /* ---------- Cycle: what a faster recurring process gives back ---------- */
  function cycle(el) {
    el.innerHTML = `<h2>What is a slow routine costing you?</h2>
      <p class="tag">Starts on my own case: 2 hours down to 15 minutes, several times a month. Try your own numbers.</p>
      <div class="demo-grid"><div>
        ${slider("b", "One run, before", 15, 480, 15, 120)}
        ${slider("t", "One run, after", 5, 240, 5, 15)}
        ${slider("k", "Runs a month", 1, 30, 1, 7)}
      </div><div><p class="say" aria-live="polite"></p><div class="out"></div>
        <div class="key"><span><i style="border-color:${css("soft")}"></i>Before</span><span><i style="border-color:${css("signal")}"></i>After</span></div></div></div>`;
    const time = m => m < 60 ? m + " min" : fmt(m / 60, m % 60 ? 2 : 0).replace(/0$/, m % 60 ? "" : "0") + " h";
    const draw = () => {
      const b = val(el, "b"), t = Math.min(val(el, "t"), b), k = val(el, "k"), free = (b - t) * k / 60;
      show(el, "b", time(b)); show(el, "t", time(t)); show(el, "k", k);
      $(el, ".say").innerHTML = free > 0 ? `Each run is <b>${fmt(Math.floor((1 - t / b) * 100))}% faster</b>. That gives back <span class="up">${fmt(free, 1)} hours a month</span>, or about ${fmt(free * 12 / 8)} working days a year.` : "No time saved yet. Shorten the run after the change.";
      const W = wide(600), gap = 3, rows = [["Before", b, "soft"], ["After", t, "signal"]];
      const u = (W - 70 - gap * k) / (b * k);
      $(el, ".out").innerHTML = svg(W, 130, `Hours spent a month: ${fmt(b * k / 60, 1)} before, ${fmt(t * k / 60, 1)} after`, rows.map(([n, m, c], i) => {
        let x = 60; const y = 10 + i * 62;
        return `<text class="lbl" x="0" y="${y + 21}">${n}</text>` + Array.from({ length: k }, () => { const w = Math.max(1.5, m * u), r = `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="32" rx="2" fill="${css(c)}"/>`; x += w + gap; return r; }).join("") + `<text x="60" y="${y + 48}">${fmt(m * k / 60, 1)} hours a month, one block per run</text>`;
      }).join(""));
    };
    el.addEventListener("input", draw); draw();
  }

  const demos = { levers, couriers, forecast, credit, cycle };
  document.querySelectorAll("[data-demo]").forEach(el => demos[el.dataset.demo](el));
})();
