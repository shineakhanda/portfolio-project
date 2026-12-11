import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/*
  Site-wide scroll behaviour, kept out of the render path:

  - Reveal: any element with [data-reveal] fades and rises into view once.
    Content is fully visible in the prerendered HTML and without JavaScript;
    the hidden start state only applies after <html> gets .motion-ready, and
    anything already on screen at that moment is revealed first, so nothing
    above the fold ever blinks or delays LCP.
  - Count-up: [data-count] numbers tick up from zero when they enter view.
    The real value is what's in the HTML, so search engines and screen
    readers always get the final figure.
  - Smooth scrolling via Lenis on mouse/trackpad, native on touch.
  - A thin reading-progress bar and a --scroll-y variable for parallax.

  Everything is skipped when the visitor prefers reduced motion.
*/

declare global {
  interface Window {
    __lenis?: { scrollTo: (target: number | HTMLElement, options?: { immediate?: boolean; offset?: number }) => void };
  }
}

const REVEAL_SELECTOR = "[data-reveal]:not(.is-revealed), [data-stagger]:not(.is-revealed)";
const COUNT_SELECTOR = "[data-count]:not([data-counted])";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function inViewport(element: Element): boolean {
  const rect = element.getBoundingClientRect();
  return rect.top < window.innerHeight * 0.95 && rect.bottom > 0;
}

function animateCount(element: HTMLElement) {
  element.setAttribute("data-counted", "true");
  const original = element.textContent ?? "";
  const match = original.match(/^(\D*)(\d+)(.*)$/);
  if (!match) return;
  const [, prefix, digits, suffix] = match;
  const target = Number.parseInt(digits, 10);
  if (!Number.isFinite(target) || target < 2) return;

  const duration = Math.min(1600, 700 + target * 12);
  const start = performance.now();
  // Reserve the final width so the layout doesn't shift while counting.
  element.style.minWidth = `${element.getBoundingClientRect().width}px`;
  element.style.display = "inline-block";

  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 4);
    element.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
    if (progress < 1) requestAnimationFrame(tick);
    else element.textContent = original;
  };
  requestAnimationFrame(tick);
}

export function ScrollEffects() {
  const { pathname } = useLocation();

  // Reveal + count-up observers. Re-armed on every route change, and a
  // MutationObserver picks up lazily loaded page content.
  useEffect(() => {
    const root = document.documentElement;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      root.classList.remove("motion-ready");
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          revealObserver.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const countObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          animateCount(entry.target as HTMLElement);
          countObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.6 },
    );

    const scan = () => {
      document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((element) => {
        if (!root.classList.contains("motion-ready") && inViewport(element)) {
          element.classList.add("is-revealed", "no-transition");
          requestAnimationFrame(() => element.classList.remove("no-transition"));
          return;
        }
        revealObserver.observe(element);
      });
      // Counters animate even above the fold: the text swap doesn't move
      // layout, and the final value is restored when the tick ends.
      document.querySelectorAll<HTMLElement>(COUNT_SELECTOR).forEach((element) => {
        countObserver.observe(element);
      });
      root.classList.add("motion-ready");
    };

    scan();

    const main = document.getElementById("main-content");
    let pending = 0;
    const mutationObserver = new MutationObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(scan);
    });
    if (main) mutationObserver.observe(main, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(pending);
      mutationObserver.disconnect();
      revealObserver.disconnect();
      countObserver.disconnect();
    };
  }, [pathname]);

  // Smooth scrolling, progress bar and the parallax variable.
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = root.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      root.style.setProperty("--scroll-progress", progress.toFixed(4));
      root.style.setProperty("--scroll-y", `${Math.round(window.scrollY)}`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    let destroyLenis: (() => void) | undefined;
    let cancelled = false;
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    if (finePointer) {
      void import("lenis")
        .then(({ default: Lenis }) => {
          if (cancelled) return;
          const lenis = new Lenis({
            lerp: 0.11,
            wheelMultiplier: 1,
            smoothWheel: true,
            anchors: { offset: -96 },
          });
          root.classList.add("has-smooth-scroll");
          window.__lenis = lenis;
          let raf = 0;
          const loop = (time: number) => {
            lenis.raf(time);
            raf = requestAnimationFrame(loop);
          };
          raf = requestAnimationFrame(loop);
          destroyLenis = () => {
            cancelAnimationFrame(raf);
            lenis.destroy();
            window.__lenis = undefined;
            root.classList.remove("has-smooth-scroll");
          };
        })
        .catch(() => {
          /* Native scrolling is a fine fallback. */
        });
    }

    return () => {
      cancelled = true;
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      destroyLenis?.();
    };
  }, []);

  return <div className="scroll-progress" aria-hidden="true" />;
}
