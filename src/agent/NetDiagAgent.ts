import { Agent } from "agents";
import type { WorkflowInstance } from "cloudflare:workers";
// Agent API: https://developers.cloudflare.com/agents/api-reference/agents-api/

type RunRow = {
  id: string;
  target: string;
  startedAt: string;
  result?: any;
  summary?: string;
  error?: string;
};

export class NetDiagAgent extends Agent<Env, { runs: RunRow[] }> {
  // Ensure state is initialized the first time the Durable Object runs
  initialState: { runs: RunRow[] } = { runs: [] };

  onStart() {
    // daily cleanup, e.g., keep last 100 runs
    this.schedule("daily at 3am", "trim");
  }

  async trim() {
    const runs = (this.state.runs ?? []).slice(-100);
    this.setState({ ...this.state, runs });
  }

  async diagnose(target: string) {
    const runId = crypto.randomUUID();
    const startedAt = new Date().toISOString();

    // Optimistically record the run
    const runs = [...(this.state.runs ?? []), { id: runId, target, startedAt }];
    this.setState({ ...this.state, runs });

    const workflowPromise = this.env.PROBE_WORKFLOW.create({
      params: { target, runId }
    });

    const tracker = workflowPromise.then((workflow) =>
      this.monitorWorkflow(runId, workflow)
    );

    // Ensure the workflow tracking continues even after this request returns
    // @ts-ignore PartyServer base class exposes Durable Object state as ctx
    this.ctx.waitUntil(tracker);

    return { runId };
  }

  // Called by index router (HTTP/WS) to fetch latest state
  async getRuns(limit = 20) {
    const runs = (this.state.runs ?? []).slice(-limit).reverse();
    return runs;
  }

  // Workflow completion webhook (simple approach: the Worker calls this)
  async recordResult(run: {
    runId: string;
    target: string;
    dns: any;
    http: any;
    headers: any;
  }) {
    const runs = this.state.runs ?? [];
    const idx = runs.findIndex((r) => r.id === run.runId);
    if (idx < 0) return;

    // Summarize with Workers AI (Llama 3.3 70B fp8-fast)
    // Model: https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/
    const prompt = [
      {
        role: "system",
        content:
          "You are a networking expert. Explain findings clearly with concrete fixes."
      },
      {
        role: "user",
        content: JSON.stringify({
          target: run.target,
          dns: run.dns,
          http: run.http,
          headers: run.headers
        })
      }
    ];

    const aiResponse = (await this.env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      messages: prompt
    })) as any;

    const response = aiResponse.response || "";

    runs[idx] = {
      ...runs[idx],
      error: undefined,
      result: run,
      summary: response
    };
    this.setState({ ...this.state, runs });

    // Push live update to connected clients
    const message = JSON.stringify({ type: "run_complete", runId: run.runId });
    this.broadcast(new TextEncoder().encode(message));
  }

  private async monitorWorkflow(
    runId: string,
    workflow: WorkflowInstance
  ) {
    try {
      while (true) {
        const status = await workflow.status();

        if (status.status === "complete" && status.output) {
          await this.recordResult(status.output as any);
          break;
        }

        if (status.status === "errored" || status.status === "terminated") {
          await this.recordError(runId, status.error || "Workflow failed");
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error("Workflow monitoring error:", error);
      await this.recordError(
        runId,
        error instanceof Error ? error.message : "Workflow monitoring failed"
      );
    }
  }

  private async recordError(runId: string, message: string) {
    const runs = this.state.runs ?? [];
    const idx = runs.findIndex((r) => r.id === runId);
    if (idx < 0) return;

    runs[idx] = {
      ...runs[idx],
      error: message,
      result: { error: message },
      summary: `❌ ${message}`
    };
    this.setState({ ...this.state, runs });

    const payload = JSON.stringify({ type: "run_error", runId, message });
    this.broadcast(new TextEncoder().encode(payload));
  }
}
