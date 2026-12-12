import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { motion as m } from "framer-motion";
import { useReducedMotion, useScroll, useSpring, useTransform, type UseScrollOptions } from "framer-motion";

/*
  Scroll-linked motion built on Framer Motion. Each component reads how far its
  own box has travelled through the viewport (useScroll), eases that number with
  a spring so it never jumps, and maps it to a transform.

  Nothing is applied on the server or before hydration, so the prerendered HTML
  is plain and fully visible. Visitors who prefer reduced motion get plain
  elements too. Smooth wheel scrolling itself comes from Lenis (ScrollEffects).
*/

type Tag = "div" | "figure" | "section";

type BaseProps = {
  as?: Tag;
  className?: string;
  children?: ReactNode;
};

const SPRING = { stiffness: 70, damping: 24, mass: 0.7, restDelta: 0.0005 } as const;

/** True once the page has hydrated and the visitor hasn't asked for reduced motion. */
function useMotionEnabled() {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && !reduced;
}

function useProgress(offset: UseScrollOptions["offset"]) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset });
  return { ref, progress: useSpring(scrollYProgress, SPRING) };
}

function pick(as: Tag = "div") {
  return m[as] as typeof m.div;
}

/** Drifts vertically at its own pace while it crosses the screen. `amount` is in pixels each way. */
export function ScrollParallax({ as, amount = 70, className, children }: BaseProps & { amount?: number }) {
  const enabled = useMotionEnabled();
  const { ref, progress } = useProgress(["start end", "end start"]);
  const y = useTransform(progress, [0, 1], [amount, -amount]);
  const Tag = pick(as);
  return (
    <Tag ref={ref} className={className} style={enabled ? { y, willChange: "transform" } : undefined}>
      {children}
    </Tag>
  );
}

/** A panel that grows from 92% to full size as it arrives. */
export function ScrollScale({ as, className, children }: BaseProps) {
  const enabled = useMotionEnabled();
  const { ref, progress } = useProgress(["start end", "start 0.35"]);
  const scale = useTransform(progress, [0, 1], [0.92, 1]);
  const opacity = useTransform(progress, [0, 0.5], [0.4, 1]);
  const Tag = pick(as);
  return (
    <Tag ref={ref} className={className} style={enabled ? { scale, opacity, willChange: "transform" } : undefined}>
      {children}
    </Tag>
  );
}

/** Content eases up and fades as its section scrolls away. */
export function ScrollFade({ as, className, children }: BaseProps) {
  const enabled = useMotionEnabled();
  const { ref, progress } = useProgress(["start start", "end start"]);
  const y = useTransform(progress, [0, 1], [0, -80]);
  const opacity = useTransform(progress, [0, 0.85], [1, 0.1]);
  const Tag = pick(as);
  return (
    <Tag ref={ref} className={className} style={enabled ? { y, opacity, willChange: "transform" } : undefined}>
      {children}
    </Tag>
  );
}

/** An image that drifts slowly inside its frame (the frame needs overflow-hidden). */
export function ScrollImage({ className, ...props }: ComponentProps<"img">) {
  const enabled = useMotionEnabled();
  const ref = useRef<HTMLImageElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const progress = useSpring(scrollYProgress, SPRING);
  const y = useTransform(progress, [0, 1], ["-5%", "5%"]);
  return (
    <m.img
      ref={ref}
      className={className}
      style={enabled ? { y, scale: 1.12 } : undefined}
      {...(props as ComponentProps<typeof m.img>)}
    />
  );
}
