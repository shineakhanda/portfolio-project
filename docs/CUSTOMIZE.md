# Make this portfolio your own

This guide takes you from a copy of the repo to a portfolio with your name, work and colours. Plan on an afternoon. Most of it is editing text in a few data files.

When you're done, follow [DEPLOYMENT.md](DEPLOYMENT.md) to put it online.

> **Please read first.** The code is MIT licensed, so you're free to use it. The portrait, project screenshots, articles, written copy and personal branding belong to Shine Akhanda and are **not** included in that licence. Replace all of them before you publish. See [LICENSE](../LICENSE).

---

## 1. Get the code running

1. Fork the repo on GitHub, or click **Use this template** if it's available.
2. Clone your copy and start the dev server:

   ```bash
   git clone https://github.com/YOUR-USERNAME/portfolio-project.git
   cd portfolio-project
   npm install
   npm run dev
   ```

3. Open `http://localhost:5173`. Changes appear as soon as you save a file.

## 2. Your profile

Open **`src/data/site.ts`**. Most personal details on the site come from here:

- `name`, `title`, `tagline`, `description`
- `location`, `phone`, `email`
- `company`, if you run one. If you don't, see [Removing the company](#removing-the-company)
- `SOCIAL_LINKS`: your profiles. Delete any you don't use.
- `ACHIEVEMENTS`: the numbers on the homepage and About page. Only use numbers you can back up. The same figures also appear in `src/data/bangla.ts`, the About page copy and `scripts/prerender.mjs` (llms.txt), so update them together.
- `src/data/openSource.ts`: the open-source projects shown on the homepage, `/projects` and `/bn`.
- `src/data/bangla.ts`: all Bangla copy for `/bn` (intro, facts, services, FAQ and Bangla search phrases).

## Motion

Scroll animations live in `src/components/motion/` and `src/styles/globals.css`. Everything follows the scroll position; nothing runs on a timer.

Reveals (once, when an element arrives):

- `data-reveal` (optionally `="left"`, `"right"`, `"scale"` or `"heading"`) fades an element in. Set `--reveal-delay` (ms) in `style` to offset it.
- `data-stagger` on a list reveals its children one after another.
- `data-count` on a number like `63+` counts it up from zero. The real value stays in the HTML.

Scroll-linked motion uses Framer Motion (`src/components/motion/ScrollMotion.tsx`). Each piece follows the scroll position through a spring, so it eases both ways and never jumps:

- `<ScrollParallax amount={40}>` drifts its content vertically at its own pace (`as="figure"` etc. changes the tag).
- `<ScrollScale>` makes a panel grow from 92% to full size as it arrives.
- `<ScrollFade>` eases a section's content up and out as it scrolls away.
- `<ScrollImage>` is an `<img>` that drifts inside its frame (the frame needs `overflow-hidden`); used on project screenshots.
- `lift-card` gives cards a gentle hover lift; `img-wipe` unveils a portrait on first paint.

Content is always visible in the prerendered HTML and without JavaScript, and every effect switches off for visitors who prefer reduced motion. Smooth scrolling uses Lenis for wheel, trackpad and touch; the feel is set by `wheelMultiplier`, `touchMultiplier` and `lerp` in `ScrollEffects.tsx` (lower = heavier).

## For AI crawlers and search tools

The build (`scripts/prerender.mjs`, `scripts/markdown.mjs`) writes these next to the HTML:

- A Markdown copy of every public page at the same address plus `.md` (`/about.md`, `/bn.md`, `/index.md`). It is generated from the rendered page, so it always matches what visitors read.
- `llms.txt` (short summary) and `llms-full.txt` (main pages in one file).
- A `<link rel="alternate" type="text/markdown">` in every page's head, and the same as a `Link` header from the worker.
- Asking for a normal page with `Accept: text/markdown` returns its Markdown copy. The `.md` files send a `canonical` header pointing at the HTML page so search engines don't index them as duplicates.
- `robots.txt` names the main search and AI retrieval bots explicitly. Edit `renderRobots` if you want a different policy for any of them.

When you add a page, add it to `src/lib/routes.ts` and it gets all of the above automatically.
