import { useEffect, useState } from "react";
import { RectLike } from "./placement";

export function useTargetTracker(
  targetId: string | null,
  enabled: boolean,
): RectLike | null {
  const [rect, setRect] = useState<RectLike | null>(null);

  useEffect(() => {
    if (!enabled || !targetId) {
      setRect(null);
      return;
    }

    let rafId: number | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;

    const findEl = (): HTMLElement | null =>
      document.querySelector<HTMLElement>(
        `[data-companion-target="${targetId}"]`,
      );

    const measure = () => {
      const el = findEl();
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      });
    };

    const scheduleMeasure = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measure);
    };

    const initialEl = findEl();
    if (initialEl) {
      const r = initialEl.getBoundingClientRect();
      const outOfView = r.top < 72 || r.bottom > window.innerHeight - 72;
      if (outOfView) {
        initialEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(initialEl);
    }

    measure();

    window.addEventListener("scroll", scheduleMeasure, { passive: true, capture: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    mutationObserver = new MutationObserver(() => {
      const el = findEl();
      if (el && resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver.observe(el);
      }
      scheduleMeasure();
    });
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-companion-target"],
    });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener("scroll", scheduleMeasure, true);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [targetId, enabled]);

  return rect;
}
