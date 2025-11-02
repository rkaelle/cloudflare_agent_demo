# 🔍 NetLens - AI Network Diagnostic Tool

![npm i agents command](./npm-agents-banner.svg)

<a href="https://deploy.workers.cloudflare.com/?url=https://github.com/cloudflare/agents-starter"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare"/></a>

An AI-powered network diagnostic tool built on Cloudflare's platform. NetLens combines Durable Objects, Workflows, Workers AI, and real-time WebSockets to provide intelligent network analysis with human-readable insights.

## 🌟 Features

### Network Diagnostics
- 🔍 **DNS Resolution**: DoH (DNS-over-HTTPS) queries via Cloudflare 1.1.1.1
- 🌐 **HTTP Reachability**: Latency measurement, status codes, and redirect chains  
- 📊 **Header Analysis**: Cache status, server info, content types, and TLS details
- 🗺️ **Geo Context**: Edge location (colo) and routing information

### AI-Powered Analysis
- 🤖 **Llama 3.3 70B**: Fast inference via Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`)
- 📝 **Actionable Insights**: Clear explanations and concrete remediation steps
- 🎯 **Context-Aware**: Understands common network issues and CF-specific features

### Platform Capabilities  
- � **Durable State**: Agent-based SQLite storage for diagnostic history
- 🔄 **Workflows**: Durable multi-step execution with automatic retries
- ⚡️ **Real-time Updates**: WebSocket streaming with hibernation support
- 📅 **Scheduled Cleanup**: Automatic state management via cron

## �️ Architecture

```
┌─────────────┐
│  Browser    │
│   (Pages)   │ ◄─── WebSocket ───┐
└─────────────┘                    │
      │                            │
      │ HTTP API                   │
      ▼                            │
┌─────────────────────────────────┴─┐
│  Cloudflare Worker                │
│  - API Routes (/api/diagnose)     │
│  - WebSocket Handler (/ws)        │
└───────────┬───────────────────────┘
            │
            ├──► NetDiagAgent (Durable Object)
            │    - State Management
            │    - Scheduling (daily cleanup)
            │    - WebSocket Broadcasting
            │
            ├──► ProbeWorkflow (Workflow)
            │    - DNS Probe (DoH 1.1.1.1)
            │    - HTTP Probe (latency)
            │    - Header Probe (cache/TLS)
            │
            └──► Workers AI
                 - Llama 3.3 70B fp8-fast
                 - Summarize findings
```

## 🚀 Quick Start

### 1. Prerequisites

- Cloudflare account (free tier works!)
- Node.js 18+ and npm

### 2. Installation

Already created? Skip to step 3. Otherwise:

```bash
npm create cloudflare@latest agents-starter -- --template=cloudflare/agents-starter
cd agents-starter
npm install
```

### 3. Local Development

```bash
# Start the dev server
npm run dev
```

Open [http://localhost:8787](http://localhost:8787) to see the NetLens UI.

### 4. Deploy to Production

```bash
# Deploy to Cloudflare Workers
npx wrangler deploy
```

## 🧪 Testing NetLens

1. **Open the UI** at your Worker URL or `localhost:8787`
2. **Enter a domain** like `example.com` or `https://cloudflare.com`
3. **Watch live progress** as the WebSocket streams diagnostic updates
4. **View AI summary** with actionable insights and remediation steps
5. **Check history** - refresh to see past diagnostics (stored in Durable Objects)

### Example Diagnostics

**Try these targets:**
- `example.com` - basic DNS + HTTP
- `cloudflare.com` - see CF-specific headers (cache status, colo)
- `httpbin.org/status/404` - test error handling
- `unreachable-domain-12345.com` - DNS failures

## 📁 Project Structure

```
agents-starter/
├── src/
│   ├── agent/
│   │   └── NetDiagAgent.ts      # Durable Object agent (state + WS)
│   ├── workflows/
│   │   └── ProbeWorkflow.ts     # Durable workflow (DNS/HTTP/headers)
│   ├── server.ts                # Worker entrypoint + API routes
│   └── ...                      # Chat agent (original starter)
├── pages/
│   └── index.html               # NetLens UI (WebSocket client)
├── wrangler.jsonc               # CF config (bindings, migrations)
└── package.json
```

## 🔧 Configuration

### Environment Variables

Create `.dev.vars` for local development:

```env
OPENAI_API_KEY=sk-...   # (Optional - for chat agent)
```

### Wrangler Configuration

Key bindings in `wrangler.jsonc`:

```jsonc
{
  "name": "netlens",
  "durable_objects": {
    "bindings": [
      { "name": "NetDiagAgent", "class_name": "NetDiagAgent" }
    ]
  },
  "workflows": [
    { "binding": "PROBE_WORKFLOW", "name": "probe-workflow", "class_name": "ProbeWorkflow" }
  ],
  "ai": {
    "binding": "AI"  // Workers AI for Llama 3.3
  },
  "vars": {
    "NETLENS_TIMEOUT_MS": "8000"
  }
}
```

## 🛠️ API Reference

### Endpoints

#### `POST /api/diagnose`
Start a new diagnostic run.

**Request:**
```json
{ "target": "example.com" }
```

**Response:**
```json
{ "runId": "uuid-here" }
```

#### `GET /api/runs`
Fetch diagnostic history (last 20 runs).

**Response:**
```json
[
  {
    "id": "uuid",
    "target": "example.com",
    "startedAt": "2025-11-01T12:00:00Z",
    "result": { "dns": {...}, "http": {...}, "headers": {...} },
    "summary": "AI-generated summary..."
  }
]
```

#### `GET /ws` (WebSocket)
Real-time updates for run completion.

**Message Format:**
```json
{ "type": "run_complete", "runId": "uuid" }
```

## 🧩 Core Components

### NetDiagAgent (Durable Object)

```typescript
export class NetDiagAgent extends Agent<Env, { runs: RunRow[] }> {
  async diagnose(target: string) { /* ... */ }
  async getRuns(limit: number) { /* ... */ }
  async recordResult(run: ProbeResult) { /* ... */ }
}
```

- **State**: SQLite-backed storage for run history
- **Scheduling**: Daily cleanup at 3am (keeps last 100 runs)
- **Broadcasting**: WebSocket fan-out on completion

### ProbeWorkflow (Workflow)

```typescript
export class ProbeWorkflow extends WorkflowEntrypoint<Env, ProbeInput> {
  async dnsProbe(target: string) { /* DoH via 1.1.1.1 */ }
  async httpProbe(target: string) { /* GET with timing */ }
  async headerProbe(target: string) { /* HEAD for metadata */ }
}
```

- **Durable**: Automatic retries and state persistence
- **Steps**: DNS → HTTP → Headers (parallel-ready)
- **Timeout**: Configurable via `NETLENS_TIMEOUT_MS`

## 🤖 AI Integration

NetLens uses **Workers AI** with Llama 3.3 70B (fp8-fast) for analysis:

```typescript
const aiResponse = await env.AI.run(
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  {
    messages: [
      { role: "system", content: "You are a networking expert..." },
      { role: "user", content: JSON.stringify(diagnosticResults) }
    ]
  }
);
```

**Model Details:**
- **Speed**: ~8-15 tokens/sec (fp8 quantization)
- **Context**: 8K tokens
- **Cost**: ~$0.001 per request (Workers AI pricing)

## 🎯 Use Cases

- **Incident Response**: Quickly diagnose site outages
- **DNS Debugging**: Verify resolution and TTLs
- **Cache Validation**: Check `cf-cache-status` headers
- **Latency Analysis**: Measure edge-to-origin time
- **TLS/Redirect Issues**: Inspect cert chains and redirects

## 🚀 Extending NetLens

### Add a New Probe

1. Add method to `ProbeWorkflow.ts`:
```typescript
async tlsProbe(target: string) {
  // Implement TLS cert inspection
}
```

2. Call in `run()`:
```typescript
const tls = await step.do("tls-probe", () => this.tlsProbe(target));
```

3. Update `ProbeResult` type and AI prompt.

### Custom AI Models

Replace the model in `NetDiagAgent.ts`:
```typescript
"@cf/meta/llama-3.3-70b-instruct-fp8-fast"
// → "@cf/meta/llama-3.1-8b-instruct"
```

### Add Vectorize (Similarity Search)

Store embeddings of past runs to surface similar incidents:

```typescript
const embedding = await env.AI.run("@cf/baai/bge-base-en-v1.5", {
  text: JSON.stringify(result)
});
await env.VECTORIZE.insert([{ id: runId, values: embedding }]);
```

## 📚 Resources

- [Cloudflare Agents SDK](https://developers.cloudflare.com/agents/)
- [Workflows Documentation](https://developers.cloudflare.com/workflows/)
- [Workers AI Models](https://developers.cloudflare.com/workers-ai/models/)
- [Durable Objects Guide](https://developers.cloudflare.com/durable-objects/)
- [DNS over HTTPS API](https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/)

## 🤝 Contributing

PRs welcome! Areas for improvement:
- Additional probes (traceroute, BGP, DNSSEC)
- Export/share diagnostics
- Multi-user support (D1 storage)
- Alerting/monitoring integrations

## 📄 License

MIT License - see LICENSE file

---

## 🎨 Original Chat Agent

This project started from the [Cloudflare Agents Starter Kit](https://github.com/cloudflare/agents-starter). The original chat agent features are still available:

### Chat Agent Routes
- `GET /` - Main chat interface (original UI in `public/`)
- Chat features: tool calling, scheduling, dark mode

### Using Both Features
- **NetLens**: Navigate to `/` → use NetLens diagnostic UI (pages/index.html)
- **Chat Agent**: Access via agent namespace routing (see original README below)

---

<details>
<summary><strong>📖 Original Chat Agent Documentation</strong></summary>

# 🤖 Chat Agent Starter Kit (Original)

## Features

- 💬 Interactive chat interface with AI
- 🛠️ Built-in tool system with human-in-the-loop confirmation
- 📅 Advanced task scheduling (one-time, delayed, and recurring via cron)
- 🌓 Dark/Light theme support
- ⚡️ Real-time streaming responses
- 🔄 State management and chat history
- 🎨 Modern, responsive UI

## Prerequisites

5. Deploy:

```bash
npm run deploy
```

## Project Structure

```
├── src/
│   ├── app.tsx        # Chat UI implementation
│   ├── server.ts      # Chat agent logic
│   ├── tools.ts       # Tool definitions
│   ├── utils.ts       # Helper functions
│   └── styles.css     # UI styling
```

## Customization Guide

### Adding New Tools

Add new tools in `tools.ts` using the tool builder:

```ts
// Example of a tool that requires confirmation
const searchDatabase = tool({
  description: "Search the database for user records",
  parameters: z.object({
    query: z.string(),
    limit: z.number().optional()
  })
  // No execute function = requires confirmation
});

// Example of an auto-executing tool
const getCurrentTime = tool({
  description: "Get current server time",
  parameters: z.object({}),
  execute: async () => new Date().toISOString()
});

// Scheduling tool implementation
const scheduleTask = tool({
  description:
    "schedule a task to be executed at a later time. 'when' can be a date, a delay in seconds, or a cron pattern.",
  parameters: z.object({
    type: z.enum(["scheduled", "delayed", "cron"]),
    when: z.union([z.number(), z.string()]),
    payload: z.string()
  }),
  execute: async ({ type, when, payload }) => {
    // ... see the implementation in tools.ts
  }
});
```

To handle tool confirmations, add execution functions to the `executions` object:

```typescript
export const executions = {
  searchDatabase: async ({
    query,
    limit
  }: {
    query: string;
    limit?: number;
  }) => {
    // Implementation for when the tool is confirmed
    const results = await db.search(query, limit);
    return results;
  }
  // Add more execution handlers for other tools that require confirmation
};
```

Tools can be configured in two ways:

1. With an `execute` function for automatic execution
2. Without an `execute` function, requiring confirmation and using the `executions` object to handle the confirmed action. NOTE: The keys in `executions` should match `toolsRequiringConfirmation` in `app.tsx`.

### Use a different AI model provider

The starting [`server.ts`](https://github.com/cloudflare/agents-starter/blob/main/src/server.ts) implementation uses the [`ai-sdk`](https://sdk.vercel.ai/docs/introduction) and the [OpenAI provider](https://sdk.vercel.ai/providers/ai-sdk-providers/openai), but you can use any AI model provider by:

1. Installing an alternative AI provider for the `ai-sdk`, such as the [`workers-ai-provider`](https://sdk.vercel.ai/providers/community-providers/cloudflare-workers-ai) or [`anthropic`](https://sdk.vercel.ai/providers/ai-sdk-providers/anthropic) provider:
2. Replacing the AI SDK with the [OpenAI SDK](https://github.com/openai/openai-node)
3. Using the Cloudflare [Workers AI + AI Gateway](https://developers.cloudflare.com/ai-gateway/providers/workersai/#workers-binding) binding API directly

For example, to use the [`workers-ai-provider`](https://sdk.vercel.ai/providers/community-providers/cloudflare-workers-ai), install the package:

```sh
npm install workers-ai-provider
```

Add an `ai` binding to `wrangler.jsonc`:

```jsonc
// rest of file
  "ai": {
    "binding": "AI"
  }
// rest of file
```

Replace the `@ai-sdk/openai` import and usage with the `workers-ai-provider`:

```diff
// server.ts
// Change the imports
- import { openai } from "@ai-sdk/openai";
+ import { createWorkersAI } from 'workers-ai-provider';

// Create a Workers AI instance
+ const workersai = createWorkersAI({ binding: env.AI });

// Use it when calling the streamText method (or other methods)
// from the ai-sdk
- const model = openai("gpt-4o-2024-11-20");
+ const model = workersai("@cf/deepseek-ai/deepseek-r1-distill-qwen-32b")
```

Commit your changes and then run the `agents-starter` as per the rest of this README.

### Modifying the UI

The chat interface is built with React and can be customized in `app.tsx`:

- Modify the theme colors in `styles.css`
- Add new UI components in the chat container
- Customize message rendering and tool confirmation dialogs
- Add new controls to the header

### Example Use Cases

1. **Customer Support Agent**
   - Add tools for:
     - Ticket creation/lookup
     - Order status checking
     - Product recommendations
     - FAQ database search

2. **Development Assistant**
   - Integrate tools for:
     - Code linting
     - Git operations
     - Documentation search
     - Dependency checking

3. **Data Analysis Assistant**
   - Build tools for:
     - Database querying
     - Data visualization
     - Statistical analysis
     - Report generation

4. **Personal Productivity Assistant**
   - Implement tools for:
     - Task scheduling with flexible timing options
     - One-time, delayed, and recurring task management
     - Task tracking with reminders
     - Email drafting
     - Note taking

5. **Scheduling Assistant**
   - Build tools for:
     - One-time event scheduling using specific dates
     - Delayed task execution (e.g., "remind me in 30 minutes")
     - Recurring tasks using cron patterns
     - Task payload management
     - Flexible scheduling patterns

Each use case can be implemented by:

1. Adding relevant tools in `tools.ts`
2. Customizing the UI for specific interactions
3. Extending the agent's capabilities in `server.ts`
4. Adding any necessary external API integrations

## Learn More

- [`agents`](https://github.com/cloudflare/agents/blob/main/packages/agents/README.md)
- [Cloudflare Agents Documentation](https://developers.cloudflare.com/agents/)
- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)

## License

MIT
