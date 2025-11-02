// Minimal durable workflow to run probes with retries and timeouts
// Docs: Workflows overview & guide
// https://developers.cloudflare.com/workflows/
// https://developers.cloudflare.com/workflows/get-started/guide/

import { WorkflowEntrypoint, WorkflowStep } from "cloudflare:workers";
import type { WorkflowEvent } from "cloudflare:workers";

type ProbeInput = {
  target: string;
  runId: string;
};

export class ProbeWorkflow extends WorkflowEntrypoint<Env, ProbeInput> {
  async run(event: WorkflowEvent<ProbeInput>, step: WorkflowStep) {
    const { target, runId } = event.payload;

    const dns = await step.do("dns-probe", async () => {
      return this.dnsProbe(target);
    });

    const http = await step.do("http-probe", async () => {
      return this.httpProbe(target);
    });

    const headers = await step.do("header-probe", async () => {
      return this.headerProbe(target);
    });

    return { runId, target, dns, http, headers };
  }

  async dnsProbe(target: string) {
    // DoH JSON via 1.1.1.1 (GET)
    // https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/make-api-requests/dns-json/
    const url = `https://cloudflare-dns.com/dns-query?ct=application/dns-json&type=A&name=${encodeURIComponent(target)}`;
    const r = await fetch(url, { headers: { accept: "application/dns-json" } });
    const j = (await r.json()) as any;
    return { status: r.status, Answer: j.Answer ?? [], Comment: j.Comment ?? null };
  }

  async httpProbe(target: string) {
    const url = target.startsWith("http") ? target : `https://${target}`;
    const t0 = Date.now();
    const r = await fetch(url, { method: "GET", redirect: "follow" });
    const t1 = Date.now();
    const bodySample = (await r.text()).slice(0, 512);
    return {
      url: r.url,
      ok: r.ok,
      status: r.status,
      elapsed_ms: t1 - t0,
      size_bytes: bodySample.length
    };
  }

  async headerProbe(target: string) {
    const url = target.startsWith("http") ? target : `https://${target}`;
    const r = await fetch(url, { method: "HEAD", redirect: "follow" });
    const h: Record<string, string> = {};
    r.headers.forEach((value, key) => {
      h[key] = value;
    });
    return {
      status: r.status,
      server: h["server"],
      cfCacheStatus: h["cf-cache-status"],
      contentType: h["content-type"],
      location: h["location"]
    };
  }
}
