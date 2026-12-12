import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/*
  Site-wide scroll behaviour: reveals as elements enter view, number count-ups,
  and smooth wheel scrolling (Lenis).

  Reveals (once, as an element enters view)
  - [data-reveal]  fades and rises; ="left" | "right" | "scale" | "heading" vary it.
  - [data-stagger] reveals its children one after another.
  - [data-count]   counts a number up from zero. The real value stays in the HTML.

  Scroll-linked motion (parallax, panels growing in, fades, drifting images)
  lives in ScrollMotion.tsx and uses Framer Motion.

  Content is fully visible in the prerendered HTML and without JavaScript; the
  hidden start states only exist once <html> has .motion-ready. Everything is
  skipped when the visitor prefers reduced motion. Smooth scrolling uses
  Lenis for wheel, trackpad and touch.
*/

type LenisLike = {
  scrollTo: (target: number | HTMLElement, options?: { immediate?: boolean; offset?: number }) => void;
  raf: (time: number) => void;
  destroy: () => void;
};

declare global {
  interface Window {
    __lenis?: LenisLike;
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

  // Reveals and count-ups. Re-armed on every route change; a MutationObserver
  // picks up lazily loaded page content.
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

  // Smooth wheel scrolling (Lenis), stepped from one animation frame loop.
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const root = document.documentElement;
    let lenis: LenisLike | undefined;
    let destroyed = false;
    let raf = 0;

    const frame = (time: number) => {
      if (destroyed) return;
      lenis?.raf(time);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    {
      void import("lenis")
        .then(({ default: Lenis }) => {
          if (destroyed) return;
          lenis = new Lenis({
            lerp: 0.06,
            wheelMultiplier: 0.38,
            smoothWheel: true,
            // Phones and tablets get the same heavier, eased feel.
            syncTouch: true,
            syncTouchLerp: 0.07,
            touchMultiplier: 0.7,
            autoRaf: false,
            anchors: { offset: -96 },
          }) as unknown as LenisLike;
          root.classList.add("has-smooth-scroll");
          window.__lenis = lenis;
        })
        .catch(() => {
          /* Native scrolling is a fine fallback. */
        });
    }

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      lenis?.destroy();
      window.__lenis = undefined;
      root.classList.remove("has-smooth-scroll");
    };
  }, []);

  return null;
}
