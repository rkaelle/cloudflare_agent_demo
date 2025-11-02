# 🚀 Quick Start Guide

## Accessing the Applications

After running `npm run dev`, you'll have access to:

### 🏠 Landing Page
**URL:** `http://localhost:8787/`

The landing page provides links to both applications with descriptions of their features.

### 🔍 NetLens - Network Diagnostic Tool
**URL:** `http://localhost:8787/netlens`

**How to use:**
1. Enter a domain (e.g., `example.com`) or full URL (e.g., `https://example.com`)
2. Click "🚀 Diagnose"
3. Watch live updates as the diagnostic runs
4. View AI-powered analysis and recommendations

**What it checks:**
- DNS resolution via Cloudflare DoH
- HTTP/HTTPS connectivity and latency
- Response headers and cache status
- TLS configuration
- AI summary with actionable insights

### 💬 AI Chat Agent
**URL:** `http://localhost:8787/c/demo`

**How to use:**
1. Type your message or question
2. The AI assistant (GPT-4) will respond
3. You can ask it to perform tasks, schedule reminders, or have general conversations
4. Chat history is persisted in Durable Objects

## API Endpoints

### NetLens API

**Start Diagnostic:**
```bash
curl -X POST http://localhost:8787/api/diagnose \
  -H "Content-Type: application/json" \
  -d '{"target": "example.com"}'
```

**Get Results:**
```bash
curl http://localhost:8787/api/runs
```

**WebSocket (for live updates):**
```javascript
const ws = new WebSocket('ws://localhost:8787/ws');
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.type === 'run_complete') {
    console.log('Diagnostic completed:', msg.runId);
  }
};
```

## Architecture Overview

```
┌──────────────────────────────────────┐
│         Your Browser                 │
├──────────────────────────────────────┤
│  / (root)        → Landing Page      │
│  /netlens        → NetLens UI        │
│  /c/demo         → Chat Agent UI     │
│  /api/diagnose   → Start diagnostic  │
│  /api/runs       → Get results       │
│  /ws             → WebSocket stream  │
└──────────────────────────────────────┘
              ↓
┌──────────────────────────────────────┐
│      Cloudflare Worker               │
├──────────────────────────────────────┤
│  • Request routing                   │
│  • Static file serving               │
│  • API endpoints                     │
└──────────────────────────────────────┘
              ↓
┌──────────────────────────────────────┐
│    Durable Objects & Services        │
├──────────────────────────────────────┤
│  NetDiagAgent   → Diagnostic state   │
│  Chat           → Chat history       │
│  ProbeWorkflow  → Network tests      │
│  Workers AI     → Llama 3.3 70B      │
└──────────────────────────────────────┘
```

## Technology Stack

- **Workers**: Edge compute for request handling
- **Durable Objects**: Stateful coordination and WebSockets
- **Workflows**: Durable multi-step execution
- **Workers AI**: Llama 3.3 70B for analysis
- **Agents SDK**: High-level abstractions
- **OpenAI GPT-4**: Chat assistant (via AI SDK)

## Development Tips

1. **View logs:** The terminal shows real-time logs from your Worker
2. **Hot reload:** Code changes automatically reload the dev server
3. **Inspect state:** Use Wrangler CLI to inspect Durable Object state
4. **Test WebSockets:** Browser DevTools Network tab shows WS traffic

## Common Issues

**"A" responses in chat:**
- Make sure your `OPENAI_API_KEY` is set in `.dev.vars`
- Restart the dev server after adding the key

**NetLens not loading:**
- Navigate to `/netlens` not just `/`
- Check browser console for errors

**WebSocket not connecting:**
- Ensure you're using the correct protocol (ws:// for local)
- Check firewall settings

## Next Steps

- Deploy to Cloudflare: `npm run deploy`
- Add custom probes in `src/workflows/ProbeWorkflow.ts`
- Extend AI prompts in `src/agent/NetDiagAgent.ts`
- Customize UI styling in `pages/netlens.html`
