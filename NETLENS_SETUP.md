# NetLens Setup & Deployment Guide

## 🎯 Quick Setup Checklist

- [x] Updated `wrangler.jsonc` with NetLens bindings
- [x] Created `ProbeWorkflow` for DNS/HTTP/Header diagnostics
- [x] Created `NetDiagAgent` with state management and AI integration
- [x] Added API routes in `server.ts`
- [x] Created NetLens UI in `pages/index.html`
- [x] Updated README.md with full documentation

## 🚀 Next Steps

### 1. Test Locally

```bash
npm run dev
```

Then visit:
- **NetLens UI**: http://localhost:8787/netlens
- **Chat Agent**: http://localhost:8787 (original)
- **API Test**: 
  ```bash
  curl -X POST http://localhost:8787/api/diagnose \
    -H "Content-Type: application/json" \
    -d '{"target":"example.com"}'
  ```

### 2. Deploy to Production

```bash
# Deploy to Cloudflare Workers
npx wrangler deploy

# Your NetLens will be live at:
# https://netlens.<your-subdomain>.workers.dev/netlens
```

### 3. Test the Live Deployment

1. Open your Worker URL + `/netlens`
2. Enter a domain (e.g., `cloudflare.com`)
3. Watch the WebSocket stream updates
4. View AI-powered analysis with Llama 3.3

## 🔍 What Was Built

### Architecture Overview

```
┌─────────────────────────────────────┐
│  NetLens Components                 │
├─────────────────────────────────────┤
│                                     │
│  🔧 ProbeWorkflow (Workflows)      │
│  → dnsProbe()   - DoH 1.1.1.1      │
│  → httpProbe()  - Latency check    │
│  → headerProbe() - Cache/TLS info  │
│                                     │
│  🤖 NetDiagAgent (Durable Object)  │
│  → diagnose()    - Start workflow  │
│  → getRuns()     - Fetch history   │
│  → recordResult() - AI summary     │
│  → broadcast()   - WebSocket push  │
│                                     │
│  🌐 API Routes (Worker)            │
│  → POST /api/diagnose              │
│  → GET  /api/runs                  │
│  → WS   /ws                        │
│                                     │
│  🎨 UI (Pages)                     │
│  → /netlens - Diagnostic interface │
│  → WebSocket client                │
│  → Real-time updates               │
│                                     │
└─────────────────────────────────────┘
```

### Key Files Modified/Created

1. **wrangler.jsonc**
   - Added `NetDiagAgent` Durable Object binding
   - Added `PROBE_WORKFLOW` Workflows binding
   - Added migration for NetDiagAgent SQLite
   - Added `NETLENS_TIMEOUT_MS` variable

2. **src/workflows/ProbeWorkflow.ts** ✨ NEW
   - DNS probe via Cloudflare DoH
   - HTTP probe with latency measurement
   - Header probe for cache/TLS analysis
   - Durable execution with automatic retries

3. **src/agent/NetDiagAgent.ts** ✨ NEW
   - Extends `Agent` class with state management
   - Schedules daily cleanup (keeps last 100 runs)
   - Integrates Llama 3.3 70B for AI summaries
   - WebSocket broadcasting for live updates

4. **src/server.ts**
   - Added `/netlens` route to serve UI
   - Added `/api/diagnose` POST endpoint
   - Added `/api/runs` GET endpoint
   - Added `/ws` WebSocket handler

5. **pages/index.html** ✨ NEW
   - Beautiful gradient UI
   - WebSocket client for real-time updates
   - Diagnostic history display
   - Mobile-responsive design

6. **env.d.ts**
   - Added `NetDiagAgent` namespace type
   - Added `PROBE_WORKFLOW` Workflow type
   - Added `NETLENS_TIMEOUT_MS` var type

7. **README.md**
   - Comprehensive NetLens documentation
   - Architecture diagrams
   - API reference
   - Extension guide

## 🧪 Testing Scenarios

### Test Case 1: Basic Domain
```bash
curl -X POST http://localhost:8787/api/diagnose \
  -H "Content-Type: application/json" \
  -d '{"target":"example.com"}'
```

**Expected:**
- DNS resolution succeeds
- HTTP 200 OK
- AI explains the site is healthy

### Test Case 2: Cloudflare Site
```bash
curl -X POST http://localhost:8787/api/diagnose \
  -H "Content-Type: application/json" \
  -d '{"target":"cloudflare.com"}'
```

**Expected:**
- CF-specific headers (`cf-cache-status`, `cf-ray`)
- Fast response times (edge-optimized)
- AI notes Cloudflare CDN usage

### Test Case 3: Error Handling
```bash
curl -X POST http://localhost:8787/api/diagnose \
  -H "Content-Type: application/json" \
  -d '{"target":"httpbin.org/status/404"}'
```

**Expected:**
- HTTP 404 status captured
- AI suggests checking URL path
- Diagnostic completes without crashing

### Test Case 4: DNS Failure
```bash
curl -X POST http://localhost:8787/api/diagnose \
  -H "Content-Type: application/json" \
  -d '{"target":"nonexistent-domain-12345.com"}'
```

**Expected:**
- DNS returns no answers
- HTTP probe may fail
- AI explains DNS resolution issue

## 🎨 UI Features

### Real-Time Updates
- WebSocket connection status indicator (green = connected)
- Auto-reconnect on disconnect (up to 5 attempts)
- Live diagnostic progress streaming

### History Display
- Shows last 20 diagnostic runs
- Color-coded status bubbles
- Collapsible JSON results
- AI summaries in readable format

### Mobile Responsive
- Works on phones, tablets, desktops
- Touch-friendly controls
- Readable mono-spaced output

## 🔐 Security Notes

### Current Setup
- No authentication (demo/MVP mode)
- All diagnostics publicly visible
- No rate limiting

### Production Recommendations
1. **Add Auth**: Use Cloudflare Access or custom auth
2. **Rate Limit**: Use Durable Objects to track per-IP limits
3. **Allowlist**: Restrict which domains can be diagnosed
4. **CORS**: Configure allowed origins in production

## 🚧 Known Limitations

1. **Workflow Completion**: Currently uses fire-and-forget with async polling. In production, use workflow events/callbacks for more reliable completion tracking.

2. **WebSocket**: May need additional error handling for hibernation edge cases.

3. **AI Response Time**: Llama 3.3 takes 2-5s. Consider adding loading states in UI.

4. **State Cleanup**: Daily cron keeps 100 runs. Adjust in `NetDiagAgent.trim()` for your needs.

## 📈 Monitoring

### Cloudflare Dashboard
- **Workers Analytics**: Request counts, errors, CPU time
- **Durable Objects**: State size, active connections
- **Workflows**: Run status, step durations
- **Workers AI**: Model invocations, token usage

### Logs
```bash
# Tail production logs
npx wrangler tail

# Filter for NetLens
npx wrangler tail --grep "NetDiag"
```

## 🎓 Learning Resources

### Cloudflare Docs
- [Agents SDK](https://developers.cloudflare.com/agents/)
- [Workflows](https://developers.cloudflare.com/workflows/)
- [Workers AI](https://developers.cloudflare.com/workers-ai/)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)

### Concepts Demonstrated
✅ Durable Objects for stateful agents  
✅ Workflows for multi-step orchestration  
✅ Workers AI (Llama 3.3 70B fp8-fast)  
✅ WebSockets with hibernation  
✅ SQLite state management  
✅ Scheduled tasks (cron)  
✅ DNS-over-HTTPS (DoH)  
✅ Real-time streaming  

## 🤝 Contributing Ideas

- [ ] Add traceroute/BGP diagnostics
- [ ] Implement Vectorize for similarity search
- [ ] Add D1 for multi-user support
- [ ] Export diagnostics as JSON/CSV
- [ ] Slack/Discord webhook notifications
- [ ] Compare diagnostics over time
- [ ] DNSSEC validation
- [ ] TLS certificate inspection
- [ ] Custom probe scripts

## 🎉 You're All Set!

Your NetLens deployment is ready. Test it locally, deploy to production, and start diagnosing networks with AI! 🚀

For questions or issues, check:
- README.md (comprehensive guide)
- Cloudflare Docs (links above)
- Community Discord: https://discord.gg/cloudflaredev
