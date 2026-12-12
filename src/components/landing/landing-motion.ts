import { useEffect, type RefObject } from "react";

/** True when the visitor asked the system for less motion. */
export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Smooth (inertial) mouse-wheel scrolling: the page eases towards where the wheel says, instead of jumping.
 * Touch, keyboard, scrollbar and horizontal trackpad gestures stay native. Off with reduced motion and on
 * touch-first devices.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion() || window.matchMedia("(pointer: coarse)").matches) return;

    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto"; // we animate ourselves

    let target = window.scrollY;
    let current = window.scrollY;
    let running = false;
    let frame = 0;

    const maxScroll = () => root.scrollHeight - window.innerHeight;

    const tick = () => {
      current += (target - current) * 0.1;
      if (Math.abs(target - current) < 0.5) {
        current = target;
        running = false;
      }
      window.scrollTo(0, current);
      if (running) frame = requestAnimationFrame(tick);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.defaultPrevented) return; // pinch-zoom, or handled elsewhere
      if (document.body.hasAttribute("data-scroll-locked")) return; // a popup is open: leave the page still
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; // horizontal gesture
      event.preventDefault();
      if (!running) {
        current = window.scrollY;
        target = window.scrollY;
      }
      const lineOrPage = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      target = Math.max(0, Math.min(maxScroll(), target + event.deltaY * lineOrPage));
      if (!running) {
        running = true;
        frame = requestAnimationFrame(tick);
      }
    };

    // Keyboard, scrollbar or in-page jumps move the page natively: follow them.
    const onScroll = () => {
      if (!running) target = current = window.scrollY;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      root.style.scrollBehavior = previous;
    };
  }, []);
}

/** Adds `is-in` to every `[data-reveal]` inside `root` the first time it scrolls into view. */
export function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const items = Array.from(host.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [root]);
}

/**
 * Scroll-linked motion, updated once per frame while scrolling:
 * - `[data-parallax="0.12"]` moves at a different speed from the page (positive = slower, drifts down).
 * - `[data-progress]` gets `--p` from 0 (just entering the screen) to 1 (scrolled past its middle).
 * - `[data-zoom]` grows from 1 to 1.12 as its parent section scrolls away (hero image).
 */
export function useScrollMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const host = root.current;
    if (!host || prefersReducedMotion()) return;

    const parallax = Array.from(host.querySelectorAll<HTMLElement>("[data-parallax]"));
    const progress = Array.from(host.querySelectorAll<HTMLElement>("[data-progress]"));
    const zoom = Array.from(host.querySelectorAll<HTMLElement>("[data-zoom]"));
    const desktop = window.matchMedia("(min-width: 768px)");
    let frame = 0;

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      for (const el of parallax) {
        if (!desktop.matches) {
          el.style.transform = "";
          continue;
        }
        const speed = Number(el.dataset.parallax) || 0;
        const rect = el.getBoundingClientRect();
        const fromCentre = rect.top + rect.height / 2 - vh / 2;
        el.style.transform = `translate3d(0, ${(fromCentre * speed).toFixed(1)}px, 0)`;
      }
      for (const el of progress) {
        const rect = el.getBoundingClientRect();
        const p = (vh * 0.9 - rect.top) / (vh * 0.9 - vh * 0.2 + rect.height * 0.5);
        el.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(3));
      }
      for (const el of zoom) {
        const section = el.parentElement?.getBoundingClientRect();
        if (!section) continue;
        const out = Math.min(1, Math.max(0, -section.top / Math.max(1, section.height)));
        el.style.setProperty("--zoom", (1 + out * 0.12).toFixed(4));
      }
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      parallax.forEach((el) => (el.style.transform = ""));
    };
  }, [root]);
}
