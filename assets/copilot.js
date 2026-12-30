/* Page for the performance copilot. Calculations: copilot-engine.js. AI: ai-service/worker.js */
(() => {
  const ENDPOINT = "https://copilot.jessicaayivi1.workers.dev/"; // the AI service (ai-service/worker.js)
  const el = document.querySelector("[data-copilot]"), $ = q => el.querySelector(q), E = ENGINE;
  const options = (list, sel) => list.map((n, i) => `<option value="${i}"${i === sel ? " selected" : ""}>${n}</option>`).join("");
  el.innerHTML = `<h2>Ask why a market missed its budget</h2>
    <p class="tag">A made-up online shop in five markets. Code calculates the gap. AI explains it.</p>
    <div class="demo-grid"><div>
      <div class="ctl"><label for="mk">Market</label><select id="mk">${options(E.MARKETS, 0)}</select></div>
      <div class="ctl"><label for="mo">Month</label><select id="mo">${options(E.MONTHS, 5)}</select></div>
      <h3 style="margin:1.4rem 0 .4rem">What if this had been on budget?</h3>
      ${E.DRIVERS.map(([id, n]) => `<label class="check"><input type="checkbox" value="${id}">${n}</label>`).join("")}
    </div><div>
      <p class="say" aria-live="polite"></p><div class="out"></div><p class="if soft" aria-live="polite"></p>
    </div></div>
    <div class="ask"><h3>Ask the AI</h3>
      <div class="presets">${E.QUESTIONS.map(q => `<button type="button">${q}</button>`).join("")}</div>
      <form><label for="q">Or ask your own question about these results</label>
      <div class="askrow"><input id="q" type="text" maxlength="240" minlength="3" required autocomplete="off"><button class="btn" type="submit">Ask</button></div></form>
      <div class="answer" aria-live="polite"></div>
      <p class="tag">Your question goes to Claude, an AI model made by Anthropic. Please don't include personal or confidential details. To limit use, the service keeps a scrambled code of your internet address for a day.</p></div>`;
  const at = () => [E.MARKETS[+$("#mk").value], +$("#mo").value];

  function draw() {
    const [market, m] = at(), r = E.analyse(market, m), worst = [...r.effects].sort((a, b) => r.gap < 0 ? a.value - b.value : b.value - a.value)[0];
    $(".say").innerHTML = `${market} closed ${r.month} at <b>${E.eur(r.actual)}</b>, <span class="${r.gap < 0 ? "down" : "up"}">${E.pct(r.pct)} ${E.dir(r.pct)} budget</span>. The biggest driver is ${worst.name.toLowerCase()}: ${E.FORMAT[worst.id](r.a[worst.id])} against ${E.FORMAT[worst.id](r.b[worst.id])}.`;
    // Steps from budget to actual
    const W = innerWidth < 600 ? 360 : 600, left = 112, right = 62, steps = [], rowH = 34;
    let run = r.budget;
    steps.push(["Budget", 0, r.budget, "soft", E.eur(r.budget)]);
    r.effects.forEach(e => { steps.push([e.name, Math.min(run, run + e.value), Math.max(run, run + e.value), e.value < 0 ? "signal" : "calm", (e.value < 0 ? "−" : "+") + E.eur(e.value)]); run += e.value; });
    steps.push(["Actual", 0, r.actual, "ink", E.eur(r.actual)]);
    const inner = steps.slice(1, -1), lo = Math.min(r.actual, r.budget, ...inner.map(s => s[1])), hi = Math.max(r.actual, r.budget, ...inner.map(s => s[2])), from = lo - (hi - lo) * .35;
    const X = v => left + (Math.max(v, from) - from) / (hi - from) * (W - left - right);
    $(".out").innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${steps.length * rowH}" role="img" aria-label="Steps from budget to actual: ${steps.map(s => s[0] + " " + s[4]).join(", ")}">${steps.map(([n, a, b, c, t], i) => `<text class="lbl" x="0" y="${i * rowH + 20}">${n}</text><rect x="${X(a).toFixed(1)}" y="${i * rowH + 5}" width="${Math.max(2, X(b) - X(a)).toFixed(1)}" height="22" rx="2" fill="var(--${c})"/><text x="${(X(b) + 7).toFixed(1)}" y="${i * rowH + 20}">${t}</text>`).join("")}</svg><p class="tag" style="margin:.4rem 0 1rem">Bars are zoomed in on the gap, so they don't start at zero.</p>`;
    const on = [...el.querySelectorAll(".check input:checked")].map(x => x.value), sales = E.whatIf(market, m, on), g = sales - r.budget;
    $(".if").textContent = on.length ? `With ${on.map(id => E.DRIVERS.find(d => d[0] === id)[1].toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")} on budget, ${r.month} closes at ${E.eur(sales)}, ${Math.abs(g) < .5 ? "exactly on budget" : `${E.eur(g)} ${E.dir(g)} budget`}.` : "Tick a driver on budget to see what fixing it would be worth.";
  }

  const add = (parent, tag, text, cls) => { const n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; parent.append(n); return n; };
  const PROBLEMS = {
    visitor_limit: "You've used your questions for today. The calculation above still works.",
    daily_limit: "The AI has reached its daily limit. The suggested questions may still work, and so does the calculation above.",
    failed_check: "The AI used a figure that isn't in the data, twice, so I'm not showing its answer. Please try another question.",
    not_ready: "The AI isn't connected yet. The calculation above works without it."
  };
  let latest = 0;
  async function ask(question) {
    const box = $(".answer"), [market, month] = at(), id = ++latest;
    box.replaceChildren();
    if (!ENDPOINT && !window.COPILOT_TEST) { add(box, "p", PROBLEMS.not_ready); return; }
    add(box, "p", "Reading the figures. This can take a few seconds.", "soft");
    let data;
    try {
      const send = window.COPILOT_TEST || fetch;
      data = await (await send(ENDPOINT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ market, month, question }) })).json();
    } catch { data = { error: "network" }; }
    if (id !== latest) return; // a newer question, market or month replaced this one
    box.replaceChildren();
    if (!data.answer) { add(box, "p", PROBLEMS[data.error] || "The AI couldn't answer just now. The calculation above still works."); return; }
    const a = data.answer;
    add(box, "p", `${market}, ${E.MONTHS[month]}: ${question}`, "soft");
    add(box, "p", a.headline, "lead");
    if (!a.in_scope) return;
    add(box, "p", a.explanation);
    if (a.causes.length) { add(box, "h4", "Likely causes, to be checked"); const l = add(box, "ul", ""); a.causes.slice(0, 3).forEach(c => { const li = add(l, "li", ""); add(li, "b", c.cause); li.append(` ${c.evidence} `); add(li, "span", `Confidence: ${c.confidence}.`, "soft"); }); }
    if (a.actions.length) { add(box, "h4", "Suggested actions"); const l = add(box, "ol", ""); a.actions.slice(0, 3).forEach(c => { const li = add(l, "li", ""); add(li, "b", c.action); li.append(` ${c.reason}`); }); }
    if (a.check_first) { add(box, "h4", "Check this first"); add(box, "p", a.check_first); }
    add(box, "p", `Written by AI.${data.figures ? ` All ${data.figures} figures in it appear in the calculated data.` : ""}${data.saved ? " This is a saved answer to a suggested question." : ""}`, "soft");
  }
  el.addEventListener("change", e => {
    if (e.target.matches("select")) { latest++; $(".answer").replaceChildren(); }
    if (e.target.matches("select, .check input")) draw();
  });
  $(".presets").addEventListener("click", e => { if (e.target.matches("button")) ask(e.target.textContent); });
  $("form").addEventListener("submit", e => { e.preventDefault(); const q = $("#q").value.trim(); if (q.length >= 3) ask(q); });
  draw();
})();
