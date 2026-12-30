# AI service for the performance copilot

A small Cloudflare Worker. It keeps the API key private, recalculates every figure itself, asks Claude for the explanation, and withholds answers that use figures not in the data.

- `worker.js`: the service. `build.sh` joins it with `../assets/copilot-engine.js` into `dist.js`, a compact file to deploy.
- `test.html`: 35 tests with a simulated AI. Serve the site on port 8123 and open `/ai-service/test.html`.

## Setup
1. **Claude Console** (platform.claude.com): buy a small amount of prepaid credit, leave automatic top-up off, and create an API key.
2. **Cloudflare**: create a Worker, paste `dist.js` as its code, and deploy.
3. In the Worker's settings, add the key as a **secret** named `ANTHROPIC_API_KEY`, and a **KV namespace** binding named `LIMITS`.
4. Put the Worker's address in `ENDPOINT` at the top of `../assets/copilot.js`.

Never put the key in a file or a chat.

Optional settings: `MODEL` (default `claude-opus-5-6`), `EFFORT` (`low`), `DAILY_LIMIT` (40), `VISITOR_LIMIT` (6). The daily counts are approximate. The prepaid credit is the hard limit.
