/* Performance copilot: data and calculations. No AI in this file.
   The page and the AI service both use it, so they always work from the same figures.
   The company, markets and numbers are made up. */
const ENGINE = (() => {
  const MONTHS = ["January", "February", "March", "April", "May", "June"];
  const SEASON = [1, 0.92, 1.02, 1.05, 1.08, 1.04];
  // Budget: visits a month (thousands), % who buy, basket in €, % of value returned, ad spend (€k), delivery days
  const BUDGET = {
    Germany: { visits: 2400, conv: 2.6, basket: 96, returns: 32, ads: 420, days: 2.2 },
    France: { visits: 1500, conv: 2.3, basket: 88, returns: 24, ads: 260, days: 2.6 },
    Italy: { visits: 1100, conv: 2.0, basket: 84, returns: 19, ads: 190, days: 3.1 },
    Poland: { visits: 900, conv: 2.2, basket: 61, returns: 21, ads: 110, days: 2.8 },
    Austria: { visits: 520, conv: 2.7, basket: 98, returns: 33, ads: 90, days: 2.4 }
  };
  const STOCK = 94; // budgeted share of best-sellers in stock, %
  // Actual against budget, January to June: visits %, conversion %, basket %, returns (points), ad spend %, stock (points), delivery days
  const ACTUAL = {
    Germany: [[1, 1, 0, 0.2, 1, 0, 0], [2, 0, 1, 0, 2, -1, 0.1], [0, -1, 0, 0.4, 0, -1, 0], [1, -3, 0, 0.8, 1, -3, 0.3], [2, -6, -1, 1.6, 2, -6, 0.8], [1, -9, -1, 2.5, 0, -8, 1.2]],
    France: [[-1, 1, 0, 0, 0, 0, 0], [0, 2, 1, -0.3, 1, 1, 0], [-4, 1, 0, 0, -8, 0, 0], [-8, 1, 1, 0.1, -18, 0, 0.1], [-11, 2, 0, -0.2, -25, 1, 0], [-10, 1, 1, 0, -24, 0, 0]],
    Italy: [[0, 0, -1, 0.1, 0, 0, 0.1], [1, 1, -2, 0, 1, 0, 0], [2, 3, -5, 0.2, 1, 1, 0], [4, 5, -9, 0.3, 2, 0, 0.1], [3, 6, -10, 0.4, 2, 0, 0], [5, 6, -12, 0.5, 3, -1, 0]],
    Poland: [[3, 1, 0, 0, 4, 0, 0], [5, 2, 0, -0.2, 6, 0, -0.1], [6, 2, 1, 0, 9, 1, -0.2], [9, 3, 1, -0.4, 12, 1, -0.4], [11, 4, 1, -0.5, 14, 1, -0.5], [12, 4, 2, -0.6, 15, 1, -0.6]],
    Austria: [[0, 0, 0, 0.1, 0, 0, 0], [-1, 1, 0, 0, 0, 0, 0], [0, -1, 1, 0.5, 0, 0, 0.1], [1, 0, 0, 1.9, 1, 0, 0], [0, -1, 0, 3.4, 0, -1, 0.1], [1, -1, 1, 4.6, 1, 0, 0]]
  };
  const DRIVERS = [["visits", "Visits"], ["conv", "Conversion"], ["basket", "Average basket"], ["returns", "Returns"]];
  const MARKETS = Object.keys(BUDGET);

  const net = d => d.visits * d.conv / 100 * d.basket * (1 - d.returns / 100); // net sales, €k
  function row(market, m) {
    const b0 = BUDGET[market], a = ACTUAL[market][m], s = SEASON[m];
    const b = { visits: b0.visits * s, conv: b0.conv, basket: b0.basket, returns: b0.returns, ads: b0.ads * s, days: b0.days, stock: STOCK };
    return { b, a: { visits: b.visits * (1 + a[0] / 100), conv: b.conv * (1 + a[1] / 100), basket: b.basket * (1 + a[2] / 100), returns: b.returns + a[3], ads: b.ads * (1 + a[4] / 100), stock: STOCK + a[5], days: b.days + a[6] } };
  }
  /* Splits the gap between budget and actual into four driver effects that add up to it exactly
     (logarithmic mean method: effect = L(actual, budget) x ln(driver actual / driver budget)). */
  function analyse(market, m) {
    const { b, a } = row(market, m), B = net(b), A = net(a);
    const L = Math.abs(A - B) < 1e-9 ? B : (A - B) / Math.log(A / B);
    const kept = d => 1 - d.returns / 100;
    const effects = DRIVERS.map(([id, name]) => ({ id, name, value: L * Math.log(id === "returns" ? kept(a) / kept(b) : a[id] / b[id]) }));
    return { market, month: MONTHS[m], m, b, a, budget: B, actual: A, gap: A - B, pct: (A / B - 1) * 100, effects };
  }
  // Net sales if the chosen drivers had been on budget, everything else as it happened
  function whatIf(market, m, ids) {
    const { b, a } = row(market, m), d = { ...a };
    ids.forEach(id => { d[id] = b[id]; });
    return net(d);
  }

  const eur = k => Math.abs(k) >= 1000 ? `€${(Math.abs(k) / 1000).toFixed(2)}M` : `€${Math.abs(k).toFixed(0)}k`;
  const pct = n => `${Math.abs(n).toFixed(1)}%`;
  const dir = n => n < 0 ? "below" : "above";
  const FORMAT = { visits: v => `${(v / 1000).toFixed(2)}M`, conv: v => `${v.toFixed(2)}%`, basket: v => `€${v.toFixed(0)}`, returns: v => `${v.toFixed(1)}%`, ads: eur, stock: v => `${v.toFixed(0)}%`, days: v => `${v.toFixed(1)} days` };

  // The only information the AI receives about the business
  function facts(market, m) {
    const r = analyse(market, m), f = (id, d) => FORMAT[id](d[id]);
    return [
      `Market: ${market}. Month: ${r.month}.`,
      `Net sales: actual ${eur(r.actual)}, budget ${eur(r.budget)}, ${eur(r.gap)} ${dir(r.gap)} budget (${pct(r.pct)} ${dir(r.pct)}).`,
      `Effect of each driver on the gap (they add up to it):`,
      ...r.effects.map(e => `- ${e.name}: ${f(e.id, r.b)} budget, ${f(e.id, r.a)} actual. ${e.value < 0 ? "Cost" : "Added"} ${eur(e.value)}.`),
      `Other signals (not part of the calculation, they only hint at causes):`,
      `- Ad spend: ${f("ads", r.b)} budget, ${f("ads", r.a)} actual.`,
      `- Best-sellers in stock: ${f("stock", r.b)} budget, ${f("stock", r.a)} actual.`,
      `- Delivery time: ${f("days", r.b)} budget, ${f("days", r.a)} actual.`,
      `If one driver had been on budget, everything else unchanged:`,
      ...r.effects.map(e => { const g = whatIf(market, m, [e.id]) - r.budget; return `- ${e.name} on budget: net sales ${eur(g)} ${dir(g)} budget.`; }),
      `Same market, earlier months: ${MONTHS.slice(0, m).map((n, i) => { const x = analyse(market, i); return `${n} ${pct(x.pct)} ${dir(x.pct)}`; }).join(", ") || "none"}.`,
      `Other markets, ${r.month}: ${MARKETS.filter(x => x !== market).map(x => { const y = analyse(x, m); return `${x} ${pct(y.pct)} ${dir(y.pct)}`; }).join(", ")}.`
    ].join("\n");
  }

  /* Every figure in the AI's answer must be one of the figures it was given.
     It catches invented numbers. It does not prove that a sentence uses the right one. */
  const NUMBER = /€?\d+(?:[.,]\d+)*(?:\s?(?:k|M|%|points?|pts?|days?)(?![A-Za-z]))?/g;
  const tidy = t => t.replace(/\s/g, "").replace(/,(?=\d{3})/g, "").replace(",", ".").replace(/day$/, "days").replace(/(points?|pts?)$/, "pts");
  function check(text, source) {
    const known = new Set((source.match(NUMBER) || []).map(tidy)), bare = new Set([...known].map(t => t.replace(/[^\d.]/g, "")));
    const found = (text.match(NUMBER) || []).map(t => t.trim());
    return { found: found.length, unknown: found.filter(t => { const n = tidy(t); return !(known.has(n) || (/^[\d.]+$/.test(n) && bare.has(n))); }) };
  }
  const QUESTIONS = ["Why did we miss or beat the budget?", "What should we fix first?", "Is this a new problem or an old one?"];
  return { MONTHS, MARKETS, DRIVERS, QUESTIONS, FORMAT, analyse, whatIf, facts, check, eur, pct, dir };
})();
