import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { markdownPathFor, pageToMarkdown } from "./markdown.mjs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const distDir = path.join(root, "dist");
const templatePath = path.join(distDir, "index.html");
const serverEntryPath = path.join(root, "dist-server", "entry-server.js");

async function loadServerEntry() {
  try {
    return await import(`${pathToFileURL(serverEntryPath).href}?t=${Date.now()}`);
  } catch (error) {
    const mjsPath = path.join(root, "dist-server", "entry-server.mjs");
    try {
      return await import(`${pathToFileURL(mjsPath).href}?t=${Date.now()}`);
    } catch {
      throw error;
    }
  }
}

function escapeXml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function absolute(siteUrl, routePath) {
  return `${siteUrl.replace(/\/$/, "")}${routePath === "/" ? "/" : routePath}`;
}

function resolveOutputPath(routePath) {
  if (routePath === "/") return path.join(distDir, "index.html");
  if (routePath === "/404") return path.join(distDir, "404.html");
  return path.join(distDir, routePath.replace(/^\//, ""), "index.html");
}

function injectPage(template, html, head, fontPreloads, lang = "en") {
  let output = template.replace('<html lang="en">', `<html lang="${lang}">`);

  if (output.includes("<!--seo-head-->")) {
    output = output.replace("<!--seo-head-->", `${fontPreloads}\n    ${head}`);
  } else {
    output = output.replace("</head>", `${fontPreloads}\n    ${head}\n  </head>`);
  }

  if (!output.includes('<div id="root"></div>')) {
    throw new Error("Could not find the empty application root in the Vite HTML template.");
  }

  output = output.replace('<div id="root"></div>', `<div id="root">${html}</div>`);
  return output;
}

function renderSitemap(siteUrl, entries, imageMap) {
  const urls = entries
    .map((entry) => {
      const lastmod = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
      const image = imageMap.get(entry.path);
      const imageXml = image
        ? `\n    <image:image>
      <image:loc>${escapeXml(absolute(siteUrl, image.src))}</image:loc>
      <image:title>${escapeXml(image.title)}</image:title>
      <image:caption>${escapeXml(image.caption)}</image:caption>
    </image:image>`
        : "";
      const alternates =
        entry.path === "/" || entry.path === "/bn"
          ? `\n    <xhtml:link rel="alternate" hreflang="en-BD" href="${escapeXml(absolute(siteUrl, "/"))}"/>\n    <xhtml:link rel="alternate" hreflang="bn-BD" href="${escapeXml(absolute(siteUrl, "/bn"))}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(absolute(siteUrl, "/"))}"/>`
          : "";
      return `  <url>
    <loc>${escapeXml(absolute(siteUrl, entry.path))}</loc>${alternates}${lastmod}${imageXml}
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`;
}

function renderRedirects(routePaths) {
  return routePaths
    .filter((routePath) => routePath !== "/" && routePath !== "/404")
    .flatMap((routePath) => [
      `${routePath} ${routePath}/index.html 200`,
      `${routePath}/ ${routePath} 301`,
    ])
    .join("\n");
}

function renderRobots(siteUrl) {
  return `# Search and retrieval policy for ${siteUrl}
# Public professional content is intended to be discoverable by search engines
# and by user-triggered AI retrieval tools. No hidden or cloaked content is served.

User-agent: *
Allow: /
Disallow: /api/
Content-Signal: ai-train=yes, search=yes, ai-input=yes

# Search and AI retrieval crawlers are explicitly welcome.
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

# Brave Search follows Googlebot's crawl permissions and does not advertise a
# differentiated user agent; this group documents that Brave is welcome too.
User-agent: Bravebot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: Applebot
Allow: /

User-agent: DuckAssistBot
Allow: /

# Every page has a plain Markdown copy at the same address plus ".md"
# (for example /about.md, /bn.md), and /llms.txt and /llms-full.txt
# summarise the whole site. Asking for a page with "Accept: text/markdown"
# returns the Markdown copy too.

# Machine-readable AI-dedicated host (same facts, JSON/Markdown/MCP format):
# https://ai.shineakhanda.dev/ and https://ai.shineakhanda.dev/mcp
Agentmap: https://ai.shineakhanda.dev/.well-known/ai-catalog.json

Sitemap: ${siteUrl.replace(/\/$/, "")}/sitemap.xml
`;
}

function renderRss(siteUrl, items) {
  const feedUrl = `${siteUrl.replace(/\/$/, "")}/rss.xml`;
  const blogUrl = `${siteUrl.replace(/\/$/, "")}/blog`;
  const entries = items
    .map((post) => {
      const url = `${blogUrl}/${post.slug}`;
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${escapeXml(post.description)}</description>
      <category>${escapeXml(post.category)}</category>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Shine Akhanda — Journal</title>
    <link>${escapeXml(blogUrl)}</link>
    <description>Practical writing on web development, digital marketing, SEO, and Linux infrastructure.</description>
    <language>en-bd</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${entries}
  </channel>
</rss>
`;
}

function renderLlmsTxt(siteUrl, projects, services, posts) {
  const base = siteUrl.replace(/\/$/, "");
  return `# Shine Akhanda

> Shine Akhanda is a web developer and digital marketing expert based in Mymensingh, Bangladesh. He is the founder and CEO of Cave Technologies. His work covers modern business websites, React and Next.js development, digital marketing, SEO, Linux server administration, bare-metal infrastructure, troubleshooting, and server recovery.

Canonical website: ${base}
Location: Mymensingh, Bangladesh
Telephone: +8801302776234
Email: me@shineakhanda.dev
Languages: English and Bangla (Bengali). Bangla overview page: ${base}/bn
Contact backend: Hono running on Cloudflare (Workers static assets or Pages Functions) at /api/contact.

## Professional identity
- Web developer and digital marketing professional.
- Founder and CEO of Cave Technologies, a business-building agency focused on websites, digital marketing, online advertising, and digital growth.
- 63+ client projects delivered for 21 companies.
- Experience helping those companies grow through websites and budget-conscious marketing.
- Builds open-source software: BreeferCP (a free cPanel & WHM alternative, https://github.com/BreeferCp/cpanel), the Breefer page builder for WordPress & WooCommerce (https://github.com/shineakhanda/breefer-page-builder) and the Breefer admin panel theme, plus smaller tools, fixes and Bangla translations.
- Name in Bangla: শাইন আখন্দ.
- Hands-on interest and experience in Linux administration, bare-metal infrastructure, troubleshooting, and recovery.
- Personal philosophy: "Web development is my profession; system administration is my passion."

## Core pages
- [Home](${base}/) (Markdown: ${base}/index.md)
- [বাংলা — Bangla overview](${base}/bn) (Markdown: ${base}/bn.md)
- [About](${base}/about)
- [Selected projects](${base}/projects)
- [Services](${base}/services)
- [Skills and technology stack](${base}/skills)
- [Journal](${base}/blog)
- [Linux and infrastructure](${base}/infrastructure)
- [Contact](${base}/contact)

## Open-source projects
- BreeferCP — free, open-source web hosting control panel built as two panels like cPanel & WHM. Go backend, React/TypeScript frontend. AGPL-3.0. https://github.com/BreeferCp/cpanel
- Breefer Page Builder — performance-first visual page builder for WordPress & WooCommerce with a free-form canvas, theme builder and static HTML output. GPL-3.0. https://github.com/shineakhanda/breefer-page-builder
- Breefer Admin Theme — white-label WordPress admin panel theme with a custom dashboard.

## বাংলায় সংক্ষেপে (Summary in Bangla)
শাইন আখন্দ ময়মনসিংহের একজন ওয়েব ডেভেলপার। ব্যবসার ওয়েবসাইট বানান, এসইও ও বিজ্ঞাপন করেন, লিনাক্স সার্ভার দেখেন। কেভ টেকনোলজিসের প্রতিষ্ঠাতা ও সিইও। ২১টি প্রতিষ্ঠানের ৬৩টির বেশি প্রজেক্টে কাজ করেছেন। BreeferCP নামে একটি ওপেন-সোর্স হোস্টিং কন্ট্রোল প্যানেল বানিয়েছেন। বিস্তারিত বাংলায়: ${base}/bn (Markdown: ${base}/bn.md)

## Selected projects
${projects.map((project) => `- [${project.title}](${base}/projects/${project.slug}) — ${project.summary} Live site: ${project.externalUrl}`).join("\n")}

## Services
${services.map((service) => `- [${service.title}](${base}/services/${service.slug}) — ${service.summary}`).join("\n")}

## Journal
${posts.map((post) => `- [${post.title}](${base}/blog/${post.slug}) — ${post.description}`).join("\n")}

## Official profiles
- GitHub: https://github.com/shineakhanda4
- GitHub (open-source projects): https://github.com/shineakhanda
- Cave Technologies GitHub: https://github.com/caveweb1920
- LinkedIn: https://linkedin.com/in/shineakhanda
- Facebook: https://fb.me/shine1920.me
- X: https://x.com/shine1920e
- YouTube: https://youtube.com/@lws-1920
- Discord: https://discord.com/users/1289181620653396100

## Machine-readable copies
- Every public page has a Markdown copy at the same address plus ".md", for example ${base}/about.md and ${base}/projects/moushafi-hospital.md.
- Requesting a page with the header "Accept: text/markdown" returns the same Markdown.
- ${base}/llms-full.txt contains the main pages in one file.
- ${base}/sitemap.xml lists every page; ${base}/rss.xml lists journal posts.
- AI-dedicated host: https://ai.shineakhanda.dev/ (JSON index), /profile.json, /services.json, /projects.json, /faq.json, and a read-only MCP server at https://ai.shineakhanda.dev/mcp. Same facts as this site, machine format only.

## Notes
This file is a concise, human-readable summary for retrieval systems. It is supplemental; the canonical website remains the authoritative source. No ranking, inclusion, or AI-answer guarantee is implied by its presence.
`;
}

async function main() {
  const { render, getPrerenderManifest, getRssItems, getEntityData } = await loadServerEntry();
  const manifest = getPrerenderManifest();
  const siteUrl = process.env.SITE_URL || process.env.VITE_SITE_URL || manifest.siteUrl;
  const { projects, services, posts, ai } = getEntityData();
  const imageMap = new Map();
  for (const project of projects) {
    if (!project.image) continue;
    imageMap.set(`/projects/${project.slug}`, {
      src: project.image,
      title: project.title,
      caption: project.imageAlt || project.summary,
    });
  }
  for (const post of posts) {
    imageMap.set(`/blog/${post.slug}`, {
      src: post.cover,
      title: post.title,
      caption: post.coverAlt || post.description,
    });
  }

  const template = await readFile(templatePath, "utf8");
  const assetFiles = await readdir(path.join(distDir, "assets"));
  const criticalFonts = ["manrope-latin-wght-normal-"]
    .map((prefix) => assetFiles.find((file) => file.startsWith(prefix) && file.endsWith(".woff2")))
    .filter(Boolean);

  const fontPreloads = criticalFonts
    .map(
      (file) =>
        `<link rel="preload" href="/assets/${file}" as="font" type="font/woff2" crossorigin />`,
    )
    .concat(
      '<link rel="preload" href="/fonts/bricolage-grotesque.woff" as="font" type="font/woff" crossorigin />',
    )
    .join("\n    ");

  const generated = [];
  const markdownPages = [];
  const publicPaths = new Set(manifest.sitemap.map((entry) => entry.path));
  const lastmodByPath = new Map(manifest.sitemap.map((entry) => [entry.path, entry.lastmod]));

  for (const routePath of manifest.paths) {
    const { html, head, lang } = await render(routePath);
    const isPublic = publicPaths.has(routePath);
    const pageHead = isPublic
      ? `${head}\n    <link rel="alternate" type="text/markdown" href="${siteUrl.replace(/\/$/, "")}${markdownPathFor(routePath)}" title="Markdown version" />`
      : head;
    const output = injectPage(template, html, pageHead, fontPreloads, lang);
    if (isPublic) {
      const markdown = pageToMarkdown({
        siteUrl,
        routePath,
        html,
        head,
        lang,
        updated: lastmodByPath.get(routePath),
      });
      if (markdown) {
        const mdFile = path.join(distDir, markdownPathFor(routePath).replace(/^\//, ""));
        await mkdir(path.dirname(mdFile), { recursive: true });
        await writeFile(mdFile, markdown, "utf8");
        markdownPages.push({ routePath, markdown });
      }
    }
    const outputPath = resolveOutputPath(routePath);
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, output, "utf8");
    generated.push(routePath);
  }

  await writeFile(
    path.join(distDir, "sitemap.xml"),
    renderSitemap(siteUrl, manifest.sitemap, imageMap),
    "utf8",
  );
  await writeFile(path.join(distDir, "robots.txt"), renderRobots(siteUrl), "utf8");
  await writeFile(path.join(distDir, "_redirects"), renderRedirects(manifest.paths), "utf8");
  await writeFile(
    path.join(distDir, ".assetsignore"),
    "_headers\n_redirects\n_routes.json\n",
    "utf8",
  );
  await writeFile(path.join(distDir, "rss.xml"), renderRss(siteUrl, posts), "utf8");
  await writeFile(
    path.join(distDir, "llms.txt"),
    renderLlmsTxt(siteUrl, projects, services, posts),
    "utf8",
  );

  // One file with the main pages, so a tool can read the site in a single request.
  const fullOrder = ["/", "/bn", "/about", "/services", "/projects", "/skills", "/infrastructure", "/contact"];
  const fullPages = fullOrder
    .map((routePath) => markdownPages.find((page) => page.routePath === routePath))
    .filter(Boolean);
  const llmsFull = `# ${siteUrl.replace(/^https?:\/\//, "")}: full text of the main pages

Each section below is a page of ${siteUrl}, converted to Markdown. For the short version, see ${siteUrl.replace(/\/$/, "")}/llms.txt.

${fullPages.map((page) => page.markdown).join("\n\n====\n\n")}`;
  await writeFile(path.join(distDir, "llms-full.txt"), llmsFull, "utf8");

  // AI-dedicated machine-readable layer. Generated from the same source data
  // as the human site (src/data/* via getEntityData) — same facts, JSON format.
  const base = siteUrl.replace(/\/$/, "");
  const aiBase = "https://ai.shineakhanda.dev";
  const writeJson = async (relativePath, value) => {
    const file = path.join(distDir, relativePath);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  };
  const aiIndex = {
    name: "Shine Akhanda — AI-dedicated machine-readable site",
    description:
      "Machine-readable version of https://shineakhanda.dev for AI crawlers and agents. Same facts as the human site, in JSON, Markdown and MCP format. The human site is canonical.",
    canonical: `${base}/`,
    languages: ["en-BD", "bn-BD"],
    endpoints: {
      profile: `${aiBase}/profile.json`,
      services: `${aiBase}/services.json`,
      projects: `${aiBase}/projects.json`,
      faq: `${aiBase}/faq.json`,
      llms: `${aiBase}/llms.txt`,
      llmsFull: `${aiBase}/llms-full.txt`,
      mcp: `${aiBase}/mcp`,
      aiCatalog: `${aiBase}/.well-known/ai-catalog.json`,
      agentCard: `${aiBase}/.well-known/agent-card.json`,
      mcpServerCard: `${aiBase}/.well-known/mcp/server-card.json`,
      apiCatalog: `${aiBase}/.well-known/api-catalog`,
      sitemap: `${base}/sitemap.xml`,
    },
    markdown: "Every public page also has a Markdown copy at the same path plus .md, on both hosts.",
    contentSignal: { "ai-train": "yes", search: "yes", "ai-input": "yes" },
  };
  await writeJson("ai-index.json", aiIndex);
  await writeJson("profile.json", { canonical: `${base}/about`, ...ai.profile });
  await writeJson("services.json", {
    canonical: `${base}/services`,
    services: ai.services,
    banglaServices: ai.banglaServices,
  });
  await writeJson("projects.json", { canonical: `${base}/projects`, projects: ai.projects });
  await writeJson("faq.json", { canonical: `${base}/services`, faqs: ai.faqs });
  await writeJson(".well-known/ai-catalog.json", {
    version: "1.0",
    name: "Shine Akhanda",
    description: ai.profile.description,
    canonical: `${base}/`,
    entries: [
      {
        identifier: "dev.shineakhanda/mcp",
        type: "application/mcp-server-card+json",
        url: `${aiBase}/.well-known/mcp/server-card.json`,
        representativeQueries: [
          "Who is a web developer in Mymensingh, Bangladesh?",
          "ময়মনসিংহের ওয়েব ডেভেলপার কে?",
          "What services does Shine Akhanda offer?",
          "Shine Akhanda projects and portfolio",
        ],
      },
      { identifier: "dev.shineakhanda/profile", type: "application/json", url: `${aiBase}/profile.json` },
      { identifier: "dev.shineakhanda/llms", type: "text/plain", url: `${aiBase}/llms.txt` },
    ],
  });
  await writeJson(".well-known/agent-card.json", {
    name: "Shine Akhanda portfolio agent",
    description:
      "Read-only agent describing Shine Akhanda, web developer in Mymensingh, Bangladesh: profile, services, projects and FAQs in English and Bangla.",
    url: `${aiBase}/`,
    version: "1.0.0",
    provider: { organization: "Cave Technologies", url: `${base}/` },
    capabilities: { streaming: false, pushNotifications: false },
    defaultInputModes: ["text/plain"],
    defaultOutputModes: ["application/json", "text/markdown"],
    skills: [
      { id: "get-profile", name: "Get profile", description: "Who Shine Akhanda is, location, contact, proof points.", tags: ["profile", "mymensingh", "web developer"] },
      { id: "get-services", name: "Get services", description: "Website development, SEO, marketing and Linux infrastructure services.", tags: ["services", "seo", "bangladesh"] },
      { id: "search-projects", name: "Search projects", description: "Portfolio projects with stack and live URLs.", tags: ["projects", "portfolio"] },
      { id: "get-faq", name: "Get FAQ", description: "Frequently asked questions in English and Bangla.", tags: ["faq", "bangla"] },
    ],
  });
  await writeJson(".well-known/mcp/server-card.json", {
    name: "dev.shineakhanda/portfolio",
    version: "1.0.0",
    description: "Read-only MCP server for Shine Akhanda's profile, services, projects and FAQs (EN/BN).",
    remotes: [{ type: "streamable-http", url: `${aiBase}/mcp` }],
    tools: ["get_profile", "get_services", "search_projects", "get_faq"],
  });
  await writeJson(".well-known/api-catalog", {
    linkset: [
      {
        anchor: `${aiBase}/`,
        item: [
          { href: `${aiBase}/profile.json`, type: "application/json" },
          { href: `${aiBase}/services.json`, type: "application/json" },
          { href: `${aiBase}/projects.json`, type: "application/json" },
          { href: `${aiBase}/faq.json`, type: "application/json" },
          { href: `${aiBase}/mcp`, type: "application/json" },
          { href: `${aiBase}/llms.txt`, type: "text/plain" },
        ],
      },
    ],
  });
  console.log("AI machine-readable files: ai-index/profile/services/projects/faq + .well-known catalogs");

  console.log(`Prerendered ${generated.length} routes.`);
  console.log(`Markdown copies: ${markdownPages.length}`);
  console.log(`Sitemap entries: ${manifest.sitemap.length}`);
  console.log(`Site URL: ${siteUrl}`);
  console.log(`Articles in RSS: ${posts.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
