# 🔍 NetLens — AI-Powered Network Diagnostic Tool

An intelligent, Cloudflare-native diagnostic app that runs network probes and explains the results with an LLM.  
Built entirely on **Cloudflare Workers**, **Durable Objects**, **Workflows**, and **Workers AI**.

---

## 🌐 Overview
**NetLens** is an AI-driven diagnostic agent that:
- Runs DNS-over-HTTPS, HTTP latency, and header-analysis probes  
- Summarizes findings via **Llama 3.3 70B (fp8-fast)** on Workers AI  
- Streams live progress to the browser over WebSockets  
- Persists run history in Durable Object SQLite state  
- Self-maintains via a daily cleanup cron  

It demonstrates Cloudflare’s end-to-end “agentic AI” stack: *Workflows → Agents → Workers AI → Pages*.

---

## 🧱 Architecture

```
┌──────────── Browser (Pages) ───────────┐
│  index.html UI — live WebSocket feed   │
│  ➤ /api/diagnose  ➤ /api/runs  ➤ /ws  │
└────────────────────────────────────────┘
              │
┌────────── Cloudflare Worker ───────────┐
│ Routes → NetDiagAgent (Durable Object) │
│         → ProbeWorkflow (Workflow)     │
│         → Workers AI (Llama 3.3 70B)   │
└────────────────────────────────────────┘
```

### Core Components
| Component | Purpose |
|------------|----------|
| **ProbeWorkflow** | Executes `dnsProbe`, `httpProbe`, and `headerProbe` with retries/timeouts |
| **NetDiagAgent** | Stores history, triggers workflows, generates AI summaries, broadcasts updates |
| **Workers AI** | Interprets probe data and writes a human-readable report |
| **Pages UI** | Minimal HTML/JS client that streams and displays results |

---

## 🚀 Quick Start

```bash
# Local dev
npm install
npm run dev
# open → http://localhost:8787

# Deploy
npx wrangler deploy
# → https://netlens.<your-subdomain>.workers.dev/
```

### Test Example
```bash
curl -X POST http://localhost:8787/api/diagnose \
  -H "Content-Type: application/json" \
  -d '{"target":"cloudflare.com"}'
```

Then open the UI to watch results stream in and see the AI summary.

---

## 🧪 Key Features

| Category | Details |
|-----------|----------|
| **Network Probes** | DNS (DoH 1.1.1.1), HTTP latency, Cache/TLS header parsing |
| **AI Analysis** | Uses Llama 3.3 70B fp8-fast for readable remediation insights |
| **State + Memory** | Durable Object SQLite keeps last 100 runs |
| **Coordination** | Workflow orchestrates probe sequence w/ retries |
| **Realtime UX** | WebSocket fan-out + hibernation-safe updates |
| **Cron Cleanup** | Daily trim scheduled via Agent `onStart()` |

---

## 🧰 Configuration (wrangler.jsonc)

```jsonc
{
  "name": "netlens",
  "durable_objects": {
    "bindings": [{ "name": "NetDiagAgent", "class_name": "NetDiagAgent" }]
  },
  "workflows": [{ "binding": "PROBE_WORKFLOW", "class_name": "ProbeWorkflow" }],
  "ai": { "binding": "AI" },
  "vars": { "NETLENS_TIMEOUT_MS": "8000" },
  "compatibility_date": "2025-10-11"
}
```

---

## 💡 Example Targets
| Target | Expected Outcome |
|---------|-----------------|
| `example.com` | Healthy 200 OK, AI notes site reachable |
| `cloudflare.com` | Shows CF headers + CDN context |
| `httpbin.org/status/404` | Captures 404 and suggests fix |
| `nonexistent-domain-12345.com` | DNS failure explanation |

---

## 🎨 UI Highlights
- Live status bubbles + JSON collapse  
- AI summaries in plain language  
- Auto-reconnect WebSocket  
- Mobile-responsive minimal layout  

---

## 🔐 Security & Limits
- Demo mode: public, unauthenticated  
- Production → add Cloudflare Access, rate-limits, and domain allowlist  

---

## 📈 Monitoring
```bash
npx wrangler tail --grep "NetDiag"
```
Inspect Durable Object size, Workflow runs, AI token usage via the Cloudflare Dashboard.

---

## 🧩 Extensions
- ➕ Traceroute / BGP probes  
- ➕ Vectorize memory for recurring issues  
- ➕ D1 multi-user storage  
- ➕ Webhook alerts (Slack/Discord)  
- ➕ TLS certificate inspection  

---

## 🧠 Concepts Demonstrated
✅ Durable Objects (state + WS)  
✅ Workflows (durable multi-step logic)  
✅ Workers AI (Llama 3.3 70B fp8-fast)  
✅ DoH 1.1.1.1 API integration  
✅ Scheduled tasks + retry logic  

---

## 📚 Resources
- [Agents SDK](https://developers.cloudflare.com/agents/)
- [Workflows](https://developers.cloudflare.com/workflows/)
- [Workers AI Models](https://developers.cloudflare.com/workers-ai/models/)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [DNS over HTTPS API](https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/)

---

## 🏁 Summary
**NetLens** proves how Cloudflare’s agentic stack can host a complete, AI-assisted diagnostic system:  
serverless execution + durable state + GPU inference + real-time UI → actionable network intelligence.  
