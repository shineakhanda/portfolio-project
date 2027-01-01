import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Simulates the Worker against the built dist/ assets (run after npm run build).
const distDir = path.resolve("dist");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml",
};
const env = {
  ASSETS: {
    async fetch(request) {
      const pathname = decodeURIComponent(new URL(request.url).pathname);
      try {
        const body = await readFile(path.join(distDir, pathname.replace(/^\//, "")));
        return new Response(body, {
          status: 200,
          headers: { "Content-Type": MIME[path.extname(pathname)] ?? "application/octet-stream" },
        });
      } catch {
        return new Response("not found", { status: 404 });
      }
    },
  },
};

// The Worker uses bundler-style extensionless imports; teach Node to resolve them.
import { register } from "node:module";
register(
  "data:text/javascript," +
    encodeURIComponent(`
      export async function resolve(specifier, context, next) {
        try { return await next(specifier, context); }
        catch (error) {
          if (specifier.startsWith(".") || specifier.startsWith("/")) {
            return next(specifier + ".ts", context);
          }
          throw error;
        }
      }`),
);
const worker = (await import(`${pathToFileURL("worker/index.ts").href}?test=${Date.now()}`))
  .default;
const call = (url, init) => worker.fetch(new Request(url, init), env);

// AI host: JSON index, noindex, CORS, canonical to main site.
const index = await call("https://ai.shineakhanda.dev/");
assert.equal(index.status, 200);
assert.match(index.headers.get("content-type"), /application\/json/);
assert.equal(index.headers.get("x-robots-tag"), "noindex, follow");
assert.equal(index.headers.get("access-control-allow-origin"), "*");
assert.match(index.headers.get("link"), /shineakhanda\.dev\/>; rel="canonical"/);
const indexBody = await index.json();
assert.ok(indexBody.endpoints.mcp.endsWith("/mcp"));

// AI host: profile + Bangla FAQ facts.
const profile = await (await call("https://ai.shineakhanda.dev/profile.json")).json();
assert.equal(profile.name, "Shine Akhanda");
assert.equal(profile.location.city, "Mymensingh");
const faq = await (await call("https://ai.shineakhanda.dev/faq.json")).json();
assert.ok(faq.faqs.bn.length > 0 && faq.faqs.en.length > 0);

// AI host: page path serves Markdown, never HTML design.
const about = await call("https://ai.shineakhanda.dev/about");
assert.equal(about.status, 200);
assert.match(about.headers.get("content-type"), /text\/markdown/);

// AI host: unknown path is a JSON 404.
const missing = await call("https://ai.shineakhanda.dev/nope-nothing");
assert.equal(missing.status, 404);
assert.match(missing.headers.get("content-type"), /application\/json/);

// Discovery files.
for (const file of [
  "/.well-known/ai-catalog.json",
  "/.well-known/agent-card.json",
  "/.well-known/mcp/server-card.json",
  "/.well-known/api-catalog",
]) {
  const res = await call(`https://ai.shineakhanda.dev${file}`);
  assert.equal(res.status, 200, file);
  await res.json();
}

// MCP: GET is 405; initialize/tools/list/tools/call work.
assert.equal((await call("https://ai.shineakhanda.dev/mcp")).status, 405);
const rpc = async (payload) => {
  const res = await call("https://ai.shineakhanda.dev/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const init = await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
assert.equal(init.body.result.serverInfo.name, "dev.shineakhanda/portfolio");
const tools = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" });
assert.deepEqual(
  tools.body.result.tools.map((tool) => tool.name),
  ["get_profile", "get_services", "search_projects", "get_faq"],
);
const profileCall = await rpc({
  jsonrpc: "2.0",
  id: 3,
  method: "tools/call",
  params: { name: "get_profile", arguments: {} },
});
assert.equal(profileCall.body.result.structuredContent.name, "Shine Akhanda");
const search = await rpc({
  jsonrpc: "2.0",
  id: 4,
  method: "tools/call",
  params: { name: "search_projects", arguments: { query: "hospital" } },
});
assert.ok(search.body.result.structuredContent.projects.length >= 1);
const bnFaq = await rpc({
  jsonrpc: "2.0",
  id: 5,
  method: "tools/call",
  params: { name: "get_faq", arguments: { language: "bn" } },
});
assert.ok(bnFaq.body.result.structuredContent.faqs.bn.length > 0);
const unknown = await rpc({
  jsonrpc: "2.0",
  id: 6,
  method: "tools/call",
  params: { name: "nope", arguments: {} },
});
assert.equal(unknown.body.error.code, -32602);

// Main host: JSON negotiation + HTML still HTML + discovery Link headers.
const jsonHome = await call("https://shineakhanda.dev/", {
  headers: { Accept: "application/json" },
});
assert.match(jsonHome.headers.get("content-type"), /application\/json/);
const htmlHome = await call("https://shineakhanda.dev/", {
  headers: { Accept: "text/html" },
});
assert.match(htmlHome.headers.get("content-type"), /text\/html/);
assert.match(htmlHome.headers.get("link"), /ai-catalog\.json/);
assert.match(htmlHome.headers.get("link"), /agent-card\.json/);
const mdHome = await call("https://shineakhanda.dev/", {
  headers: { Accept: "text/markdown" },
});
assert.match(mdHome.headers.get("content-type"), /text\/markdown/);

console.log("AI worker tests passed (ai host, MCP, JSON negotiation, discovery).");
