import { cn } from "@/lib/utils";

export type ScrollTextItem = { text: string; lang?: "en" | "bn"; muted?: boolean };

type ScrollTextProps = {
  items: readonly ScrollTextItem[];
  /** 1 slides the text right to left as the page scrolls down, -1 left to right. */
  direction?: 1 | -1;
  /** Distance multiplier. 1 is a comfortable default. */
  speed?: number;
  className?: string;
};

/*
  Large words that slide sideways as the visitor scrolls, driven by
  ScrollEffects (not by a timer). It is decoration that repeats content found
  elsewhere on the page, so it is hidden from screen readers. Without
  JavaScript, or with reduced motion, the row simply sits still, centred.
*/
export function ScrollText({ items, direction = 1, speed = 1, className }: ScrollTextProps) {
  return (
    <div className={cn("scroll-text", className)} aria-hidden="true">
      <div
        className="scroll-text-track"
        data-scroll-x={direction}
        data-scroll-speed={speed}
      >
        {[0, 1, 2, 3].map((copy) =>
          items.map((item) => (
            <span
              key={`${copy}-${item.text}`}
              lang={item.lang}
              className={cn("scroll-text-item", item.muted && "scroll-text-muted")}
            >
              {item.text}
              <i className="scroll-text-dot" />
            </span>
          )),
        )}
      </div>
    </div>
  );
}
