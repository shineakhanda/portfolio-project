import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/*
  Site-wide scroll behaviour. Everything is driven by how far the visitor has
  scrolled, not by timers, and runs from one animation frame loop so smooth
  scrolling and the effects below stay in step.

  Reveals (once, as an element enters view)
  - [data-reveal]  fades and rises; ="left" | "right" | "scale" | "heading" vary it.
  - [data-stagger] reveals its children one after another.
  - [data-count]   counts a number up from zero. The real value stays in the HTML.

  Scroll-linked (continuous, follows the scroll position both ways)
  - [data-scroll-x="1|-1"]  slides a row of text sideways; skews slightly with scroll speed.
                            Optional data-scroll-speed multiplier.
  - [data-parallax="0.12"]  drifts vertically at a fraction of the scroll (negative reverses).
  - [data-scroll-scale]     a panel grows from 90% to full size as it arrives.
  - [data-scroll-fade]      content eases up and fades as its section scrolls away.

  Content is fully visible in the prerendered HTML and without JavaScript; the
  hidden start states only exist once <html> has .motion-ready. Everything is
  skipped when the visitor prefers reduced motion. Smooth wheel scrolling uses
  Lenis on mouse and trackpad; touch devices keep native scrolling.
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
const SCENE_SELECTOR = "[data-scroll-x], [data-parallax], [data-scroll-scale], [data-scroll-fade]";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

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

  // Smooth scrolling and scroll-linked scenes, in one animation frame loop.
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const root = document.documentElement;
    let lenis: LenisLike | undefined;
    let destroyed = false;
    let raf = 0;

    // Elements currently near the viewport, so off-screen ones cost nothing.
    const visible = new Set<HTMLElement>();
    const tracked = new Set<HTMLElement>();
    const skew = new WeakMap<HTMLElement, number>();
    const sceneObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const element = entry.target as HTMLElement;
          if (entry.isIntersecting) visible.add(element);
          else visible.delete(element);
        }
      },
      { rootMargin: "25% 0px 25% 0px" },
    );

    const track = () => {
      document.querySelectorAll<HTMLElement>(SCENE_SELECTOR).forEach((element) => {
        if (tracked.has(element)) return;
        tracked.add(element);
        // Measure the parent: it doesn't move with the element's own transform.
        sceneObserver.observe(element.parentElement ?? element);
        element.dataset.sceneReady = "true";
      });
    };

    // The observer watches parents; map them back to the scene elements.
    const parentVisible = (element: HTMLElement) => visible.has(element.parentElement ?? element);

    let lastY = window.scrollY;
    const frame = (time: number) => {
      if (destroyed) return;
      lenis?.raf(time);

      const y = window.scrollY;
      const velocity = y - lastY;
      lastY = y;
      const vh = window.innerHeight;
      const vw = window.innerWidth;

      for (const element of tracked) {
        if (!element.isConnected) {
          tracked.delete(element);
          continue;
        }
        if (!parentVisible(element)) continue;
        const box = (element.parentElement ?? element).getBoundingClientRect();
        // 0 when the box enters at the bottom of the screen, 1 when it leaves at the top.
        const pass = clamp((vh - box.top) / (vh + box.height), 0, 1);

        if (element.dataset.scrollX) {
          const direction = Number(element.dataset.scrollX) || 1;
          const speed = Number(element.dataset.scrollSpeed) || 1;
          const x = (0.5 - pass) * vw * 0.6 * speed * direction;
          const target = clamp(-velocity * 0.22 * direction, -8, 8);
          const next = (skew.get(element) ?? 0) + (target - (skew.get(element) ?? 0)) * 0.12;
          skew.set(element, next);
          element.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), 0, 0) skewX(${next.toFixed(2)}deg)`;
        }

        if (element.dataset.parallax) {
          const amount = Number(element.dataset.parallax) || 0;
          element.style.transform = `translate3d(0, ${((0.5 - pass) * amount * vh).toFixed(1)}px, 0)`;
        }

        if (element.hasAttribute("data-scroll-scale")) {
          const arrive = clamp((vh - box.top) / (vh * 0.7), 0, 1);
          const scale = 0.9 + 0.1 * easeOut(arrive);
          element.style.transform = `scale(${scale.toFixed(4)})`;
        }

        if (element.hasAttribute("data-scroll-fade")) {
          const away = clamp(-box.top / (box.height * 0.75), 0, 1);
          element.style.transform = `translate3d(0, ${(-away * 70).toFixed(1)}px, 0)`;
          element.style.opacity = (1 - away * 0.9).toFixed(3);
        }
      }

      raf = requestAnimationFrame(frame);
    };

    track();
    raf = requestAnimationFrame(frame);

    const main = document.getElementById("main-content");
    let pending = 0;
    const mutationObserver = new MutationObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(track);
    });
    if (main) mutationObserver.observe(main, { childList: true, subtree: true });

    if (window.matchMedia("(pointer: fine)").matches) {
      void import("lenis")
        .then(({ default: Lenis }) => {
          if (destroyed) return;
          lenis = new Lenis({
            lerp: 0.085,
            wheelMultiplier: 0.95,
            smoothWheel: true,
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
      cancelAnimationFrame(pending);
      mutationObserver.disconnect();
      sceneObserver.disconnect();
      lenis?.destroy();
      window.__lenis = undefined;
      root.classList.remove("has-smooth-scroll");
    };
  }, []);

  return null;
}
