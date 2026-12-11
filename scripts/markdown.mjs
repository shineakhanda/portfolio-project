import TurndownService from "turndown";

/*
  Builds a clean Markdown twin of every public page from the HTML that was
  just prerendered, so the Markdown can never drift from what visitors read.
  Crawlers and AI tools get the content without navigation, scripts or
  layout markup, at a fraction of the tokens.
*/

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };

function decode(text) {
  return text.replace(/&(amp|lt|gt|quot|#x27|#39);/g, (match) => ENTITIES[match] ?? match);
}

function pick(head, pattern) {
  const match = head.match(pattern);
  return match ? decode(match[1]).trim() : "";
}

function createConverter(siteUrl) {
  const base = siteUrl.replace(/\/$/, "");
  const turndown = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    emDash: "-",
  });

  // Decorative or interactive-only parts add nothing for a reader of the text.
  turndown.remove(["script", "style", "svg", "button", "form", "nav", "noscript", "iframe", "picture source"]);
  turndown.addRule("hidden", {
    filter: (node) => node.getAttribute?.("aria-hidden") === "true",
    replacement: () => "",
  });

  // Keep the label and value of facts lists together.
  turndown.addRule("definitionTerm", {
    filter: "dt",
    replacement: (content) => `\n- **${content.trim()}:** `,
  });
  turndown.addRule("definitionValue", {
    filter: "dd",
    replacement: (content) => `${content.trim()}\n`,
  });
  turndown.addRule("definitionList", {
    filter: "dl",
    replacement: (content) => `\n${content.replace(/\n{2,}/g, "\n")}\n`,
  });

  // A heading inside a list item reads better as bold text than as "1.  ### Title".
  turndown.addRule("listHeading", {
    filter: (node) => /^H[2-6]$/.test(node.nodeName) && node.parentNode?.nodeName === "LI",
    replacement: (content) => `**${content.trim()}**\n\n`,
  });

  // FAQ items are <details><summary>: show the question as a heading.
  turndown.addRule("summary", {
    filter: "summary",
    replacement: (content) => `\n\n### ${content.replace(/^#+\s*/gm, "").trim()}\n\n`,
  });

  return (html) =>
    turndown
      // Neighbouring inline elements ("<span>a</span><span>b</span>") are separate words on screen.
      .turndown(html.replace(/<\/(span|strong|em|b)>(?=<(span|strong|em|b)\b)/g, "</$1> "))
      // Two links side by side (a pair of buttons) need a separator to stay readable.
      .replace(/(\]\([^)\s]*\))(?=\[)/g, "$1 · ")
      .replace(/\]\((\/[^)\s]*)\)/g, (_, href) => `](${base}${href})`)
      .replace(/\n{3,}/g, "\n\n")
      .trim();
}

export function markdownPathFor(routePath) {
  return routePath === "/" ? "/index.md" : `${routePath}.md`;
}

/** Returns the Markdown text for one prerendered page, or null if it has no <main>. */
export function pageToMarkdown({ siteUrl, routePath, html, head, lang, updated }) {
  const base = siteUrl.replace(/\/$/, "");
  const main = html.match(/<main[^>]*>([\s\S]*)<\/main>/);
  if (!main) return null;

  const convert = createConverter(siteUrl);
  const body = convert(main[1]);
  const title = pick(head, /<title>([^<]*)<\/title>/);
  const description = pick(head, /<meta name="description" content="([^"]*)"/);
  const url = `${base}${routePath === "/" ? "/" : routePath}`;

  const header = [
    `# ${title || routePath}`,
    description ? `\n> ${description}` : "",
    `\nSource: ${url}`,
    `Language: ${lang}`,
    updated ? `Last updated: ${updated}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return `${header}\n\n---\n\n${body}\n`;
}
