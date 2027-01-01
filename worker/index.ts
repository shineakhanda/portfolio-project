import { app, type Bindings } from "../src/server/api";

type Env = Bindings & {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
};

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Powered-By": "PHP, Hono",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; upgrade-insecure-requests",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
};

function withHeaders(
  response: Response,
  pathname: string,
  status = response.status,
): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  if (pathname === "/privacy" || pathname.startsWith("/blog/tags/")) {
    headers.set("X-Robots-Tag", "noindex, follow");
  }
  return new Response(response.body, {
    status,
    statusText: response.statusText,
    headers,
  });
}

/** Address of the Markdown copy of a page: "/" -> "/index.md", "/about" -> "/about.md". */
function markdownPath(pathname: string): string {
  return pathname === "/" ? "/index.md" : `${pathname}.md`;
}

function wantsMarkdown(request: Request): boolean {
  const accept = request.headers.get("Accept") ?? "";
  return accept.includes("text/markdown");
}

/** Markdown copies repeat the page's content, so they point search engines back at the HTML page. */
function markdownResponse(response: Response, pathname: string, origin: string): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  headers.set("Content-Type", "text/markdown; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=3600");
  headers.set("Vary", "Accept");
  const htmlPath = pathname === "/index.md" ? "/" : pathname.replace(/\.md$/, "");
  headers.set("Link", `<${origin}${htmlPath}>; rel="canonical"`);
  return new Response(response.body, { status: response.status, headers });
}

async function fetchAsset(
  env: Env,
  request: Request,
  assetPath: string,
): Promise<Response> {
  const url = new URL(assetPath, request.url);
  const assetRequest = new Request(url, {
    method: request.method,
    headers: request.headers,
  });
  return env.ASSETS.fetch(assetRequest);
}


const AI_HOST = "ai.shineakhanda.dev";
const MAIN_ORIGIN = "https://shineakhanda.dev";

/** JSON endpoints generated at build time from the same data as the human site. */
const AI_JSON_PATHS: Record<string, string> = {
  "/": "/ai-index.json",
  "/profile.json": "/profile.json",
  "/services.json": "/services.json",
  "/projects.json": "/projects.json",
  "/faq.json": "/faq.json",
  "/.well-known/ai-catalog.json": "/.well-known/ai-catalog.json",
  "/.well-known/agent-card.json": "/.well-known/agent-card.json",
  "/.well-known/mcp/server-card.json": "/.well-known/mcp/server-card.json",
  "/.well-known/api-catalog": "/.well-known/api-catalog",
};

/** Main-host pages that also answer as JSON when asked with Accept: application/json. */
const JSON_NEGOTIATION: Record<string, string> = {
  "/": "/profile.json",
  "/about": "/profile.json",
  "/services": "/services.json",
  "/projects": "/projects.json",
  "/bn": "/faq.json",
};

function wantsJson(request: Request): boolean {
  const accept = request.headers.get("Accept") ?? "";
  return accept.includes("application/json") && !accept.includes("text/html");
}

/** Machine-readable responses: noindex, CORS-open, canonical back to the human site. */
function machineResponse(
  response: Response,
  contentType: string,
  canonicalPath: string,
): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  headers.set("Content-Type", contentType);
  headers.set("Cache-Control", "public, max-age=3600");
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("X-Robots-Tag", "noindex, follow");
  headers.set("Link", `<${MAIN_ORIGIN}${canonicalPath}>; rel="canonical"`);
  return new Response(response.body, { status: response.status, headers });
}

const MCP_TOOLS = [
  {
    name: "get_profile",
    description:
      "Get Shine Akhanda's profile: web developer in Mymensingh, Bangladesh, founder of Cave Technologies, contact details and proof points.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_services",
    description:
      "List services: website development, SEO, digital marketing, Linux infrastructure (English and Bangla summaries).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "search_projects",
    description: "Search portfolio projects by keyword (title, category, stack). Empty query returns all.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "Keyword to match" } },
      additionalProperties: false,
    },
  },
  {
    name: "get_faq",
    description: "Get frequently asked questions in English and Bangla (ময়মনসিংহের ওয়েব ডেভেলপার সম্পর্কে প্রশ্ন).",
    inputSchema: {
      type: "object",
      properties: {
        language: { type: "string", enum: ["en", "bn", "all"], description: "FAQ language" },
      },
      additionalProperties: false,
    },
  },
] as const;

function mcpResult(id: unknown, result: unknown): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, result }), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}

function mcpError(id: unknown, code: number, message: string, status = 200): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } }), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}

async function readAssetJson(env: Env, request: Request, assetPath: string): Promise<unknown> {
  const response = await fetchAsset(env, request, assetPath);
  if (response.status !== 200) throw new Error(`Missing generated asset ${assetPath}`);
  return response.json();
}

/** Read-only MCP server (streamable HTTP, JSON-RPC) over the generated JSON data. */
async function handleMcp(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, MCP-Protocol-Version",
      },
    });
  }
  if (request.method !== "POST") {
    return mcpError(null, -32000, "Method Not Allowed: use POST for MCP", 405);
  }
  const bodyText = await request.text();
  if (bodyText.length > 65536) {
    return mcpError(null, -32600, "Request body too large", 413);
  }
  let rpc: { id?: unknown; method?: string; params?: Record<string, unknown> };
  try {
    rpc = JSON.parse(bodyText) as typeof rpc;
  } catch {
    return mcpError(null, -32700, "Parse error", 400);
  }
  const id = rpc.id ?? null;
  switch (rpc.method) {
    case "initialize":
      return mcpResult(id, {
        protocolVersion: "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "dev.shineakhanda/portfolio", version: "1.0.0" },
        instructions:
          "Read-only facts about Shine Akhanda, web developer in Mymensingh, Bangladesh. Canonical human site: https://shineakhanda.dev",
      });
    case "notifications/initialized":
      return new Response(null, { status: 202, headers: { "Access-Control-Allow-Origin": "*" } });
    case "ping":
      return mcpResult(id, {});
    case "tools/list":
      return mcpResult(id, { tools: MCP_TOOLS });
    case "tools/call": {
      const name = rpc.params?.name as string | undefined;
      const args = (rpc.params?.arguments ?? {}) as Record<string, unknown>;
      try {
        let data: unknown;
        if (name === "get_profile") {
          data = await readAssetJson(env, request, "/profile.json");
        } else if (name === "get_services") {
          data = await readAssetJson(env, request, "/services.json");
        } else if (name === "search_projects") {
          const all = (await readAssetJson(env, request, "/projects.json")) as {
            projects: Array<Record<string, unknown>>;
          };
          const query = String(args.query ?? "").toLowerCase();
          data = {
            projects: query
              ? all.projects.filter((project) =>
                  JSON.stringify(project).toLowerCase().includes(query),
                )
              : all.projects,
          };
        } else if (name === "get_faq") {
          const all = (await readAssetJson(env, request, "/faq.json")) as {
            faqs: { en: unknown; bn: unknown };
          };
          const language = String(args.language ?? "all");
          data =
            language === "en"
              ? { faqs: { en: all.faqs.en } }
              : language === "bn"
                ? { faqs: { bn: all.faqs.bn } }
                : all;
        } else {
          return mcpError(id, -32602, `Unknown tool: ${name ?? "(none)"}`);
        }
        return mcpResult(id, {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          structuredContent: data,
          isError: false,
        });
      } catch (error) {
        return mcpError(id, -32603, `Internal error: ${String(error)}`);
      }
    }
    default:
      return mcpError(id, -32601, `Method not found: ${rpc.method ?? "(none)"}`);
  }
}

/**
 * AI-dedicated host: only machine-readable content (JSON, Markdown, MCP).
 * Same facts as the human site; canonical headers point back to it.
 */
async function handleAiHost(request: Request, env: Env, pathname: string): Promise<Response> {
  if (pathname === "/mcp") {
    return handleMcp(request, env);
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(JSON.stringify({ error: "Method Not Allowed", index: `https://${AI_HOST}/` }), {
      status: 405,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    });
  }
  const jsonAsset = AI_JSON_PATHS[pathname];
  if (jsonAsset) {
    const asset = await fetchAsset(env, request, jsonAsset);
    if (asset.status === 200) {
      const type =
        pathname === "/.well-known/api-catalog"
          ? "application/linkset+json"
          : "application/json; charset=utf-8";
      return machineResponse(asset, type, pathname === "/" ? "/" : pathname);
    }
  }
  if (pathname === "/llms.txt" || pathname === "/llms-full.txt" || pathname === "/robots.txt") {
    const asset = await fetchAsset(env, request, pathname);
    if (asset.status === 200) {
      return machineResponse(asset, "text/plain; charset=utf-8", pathname);
    }
  }
  // Page paths answer with their Markdown copy; no HTML design on this host.
  if (!/\.[a-z0-9]+$/i.test(pathname) || pathname.endsWith(".md")) {
    const mdPath = pathname.endsWith(".md") ? pathname : markdownPath(pathname);
    const markdown = await fetchAsset(env, request, mdPath);
    if (markdown.status === 200) {
      const htmlPath = mdPath === "/index.md" ? "/" : mdPath.replace(/\.md$/, "");
      return machineResponse(markdown, "text/markdown; charset=utf-8", htmlPath);
    }
  }
  return new Response(
    JSON.stringify({
      error: "Not found on the AI-dedicated host",
      index: `https://${AI_HOST}/`,
      canonical: `${MAIN_ORIGIN}${pathname}`,
    }),
    {
      status: 404,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "X-Robots-Tag": "noindex, follow",
      },
    },
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return new Response("Bad Request", { status: 400, headers: SECURITY_HEADERS });
    }

    if (url.hostname === AI_HOST) {
      return handleAiHost(request, env, pathname);
    }

    if (pathname === "/mcp") {
      return handleMcp(request, env);
    }

    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return app.fetch(request, env);
    }

    // Agents asking for JSON get the machine-readable copy of key pages.
    const jsonAsset = JSON_NEGOTIATION[pathname];
    if (jsonAsset && wantsJson(request) && (request.method === "GET" || request.method === "HEAD")) {
      const asset = await fetchAsset(env, request, jsonAsset);
      if (asset.status === 200) {
        const result = machineResponse(asset, "application/json; charset=utf-8", pathname);
        result.headers.delete("X-Robots-Tag");
        result.headers.set("Vary", "Accept");
        return result;
      }
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: SECURITY_HEADERS });
    }

    if (pathname !== "/" && pathname.endsWith("/")) {
      const redirectUrl = new URL(url);
      redirectUrl.pathname = pathname.replace(/\/+$/, "");
      return Response.redirect(redirectUrl.toString(), 301);
    }

    // Tools that ask for Markdown get the Markdown copy of the page.
    if (!/\.[a-z0-9]+$/i.test(pathname) && wantsMarkdown(request)) {
      const markdown = await fetchAsset(env, request, markdownPath(pathname));
      if (markdown.status === 200) {
        return markdownResponse(markdown, markdownPath(pathname), url.origin);
      }
    }

    let response: Response;
    if (pathname === "/") {
      response = await fetchAsset(env, request, "/index.html");
    } else if (/\.[a-z0-9]+$/i.test(pathname)) {
      response = await fetchAsset(env, request, pathname);
      if (pathname.endsWith(".md") && response.status === 200) {
        return markdownResponse(response, pathname, url.origin);
      }
    } else {
      response = await fetchAsset(env, request, `${pathname}/index.html`);
      if (response.status === 404) {
        response = await fetchAsset(env, request, `${pathname}.html`);
      }
    }

    if (response.status === 404) {
      const notFound = await fetchAsset(env, request, "/404.html");
      return withHeaders(notFound, pathname, 404);
    }

    const result = withHeaders(response, pathname);
    const contentType = result.headers.get("Content-Type") ?? "";
    if (contentType.includes("text/html") && response.status === 200) {
      // Tell caches the answer can differ for Markdown requests, and point to the Markdown copy.
      result.headers.append("Vary", "Accept");
      result.headers.set(
        "Link",
        [
          `<${url.origin}${markdownPath(pathname)}>; rel="alternate"; type="text/markdown"`,
          `<https://${AI_HOST}/.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/json"`,
          `<https://${AI_HOST}/.well-known/agent-card.json>; rel="agent-card"; type="application/json"`,
          `<${url.origin}/llms.txt>; rel="alternate"; type="text/plain"; title="llms.txt"`,
        ].join(", "),
      );
    }
    return result;
  },
};
