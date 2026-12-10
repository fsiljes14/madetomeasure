/* Scroll engine — one requestAnimationFrame loop for scroll-driven sections.
 * Lenis (smooth wheel scrolling) advances first, then every subscribed section reads
 * its own progress and writes styles straight onto its elements.
 * Adapted from the Scrolltide AI Studio "engine" pattern (MIT). */
window.Scroll = (() => {
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  /** Where v sits between a and b, clamped to 0–1. Every beat is written in this unit. */
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const easeOutCubic = t => 1 - (1 - t) ** 3;
  const smoothstep = t => t * t * (3 - 2 * t);

  /** 0 when a tall section's top meets the viewport top, 1 when its sticky child unpins. */
  function pinProgress(el) {
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    return { p: clamp(-rect.top / Math.max(1, rect.height - vh)), rect, vh };
  }

  const subscribers = new Set();
  let lenis = null, raf = 0;

  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Start the loop (idempotent). Smoothing is skipped for reduced motion. */
  function start() {
    if (raf) return;
    if (!reducedMotion() && window.Lenis) lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
    const loop = time => {
      lenis?.raf(time);
      subscribers.forEach(fn => fn(time));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    lenis?.destroy();
    lenis = null;
    subscribers.clear();
  }

  /** Run render(p) for one pinned section, only while it's on screen and its progress moved. */
  function drive(section, render) {
    let last = -1;
    const fn = () => {
      const { p, rect, vh } = pinProgress(section);
      if (rect.bottom < 0 || rect.top > vh) return;
      if (Math.abs(p - last) < 0.00005) return;
      last = p;
      render(p, rect, vh);
    };
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }

  /** Run fn(time) every frame (for scenes that animate on their own, like the 3D factory). */
  function onFrame(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }

  /** Jump straight to y (px), keeping Lenis's own target in step with the page. */
  function jump(y) {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }

  /** In-page links glide through Lenis when it's running, else native smooth scroll. */
  function scrollTo(el) {
    if (lenis) lenis.scrollTo(el, { duration: 1.4 });
    else el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  return { clamp, lerp, range, easeOutCubic, smoothstep, start, stop, drive, onFrame, jump, scrollTo };
})();
