/* World — the home page set inside the mill. One fixed, full-window layer behind the
 * whole page shows the archive photographs in 3D (js/photo3d/); the page scrolls over
 * it as newspaper sheets. Every block of the page names its scene (data-scene), so
 * the walk is the page itself: the scene changes as its first block reaches the
 * middle of the window, dipping through darkness at each seam.
 * Without WebGL, with reduced motion, or if three.js can't load, the same photographs
 * are shown flat behind the page and change at the same seams. */
window.World = (() => {
  // Scenes in walk order (assets/scenes/<key>.*, tools/photo_depth.py) and the
  // newspaper cutting that opens each chapter.
  const CHAPTERS = {
    hall: { no: 'I', kicker: 'The Mill', title: 'Made the old way.',
      dek: 'A hall of wooden looms, light from high windows, and people who knew who each cloth was for.' },
    light: { no: 'II', kicker: 'The Loom', title: 'Long-staple cotton, woven tight.',
      dek: 'Every shirt starts as thread, woven dense enough to hold its shape for years.' },
    hands: { no: 'III', kicker: 'The Weaver', title: 'Every thread through a hand.',
      dek: 'Our cloth is checked by eye and by touch before anyone cuts it.' },
    ledger: { no: 'IV', kicker: 'The Ledger', title: 'Cut to your three measures.',
      dek: 'Back width, waist and biceps, written down for one person. No S, M or L.' },
    yarn: { no: 'V', kicker: 'The Workroom', title: 'Sewn one by one.',
      dek: 'One person sews your shirt from first seam to woven side label.' },
  };
  const KEYS = Object.keys(CHAPTERS);
  const SEAM = 0.32; // half-height of each dip to darkness, in window heights

  function supported() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
  }

  /** A chapter-opening block: the newspaper cutting floating over its scene. */
  const chapter = key => {
    const c = CHAPTERS[key];
    return `
    <section class="w-chapter" data-scene="${key}">
      <article class="w-cutting" data-reveal>
        <p class="w-kicker"><span>No. ${c.no}</span> · ${c.kicker}</p>
        <h2 class="w-headline">${c.title}</h2>
        <p class="w-dek">${c.dek}</p>
      </article>
    </section>`;
  };

  /** Cuttings and sheets ease in the first time they're seen ([data-reveal] → .is-in). */
  function watchReveals(root) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -12% 0px' });
    root.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));
    return () => io.disconnect();
  }

  /** The fixed layers: the world itself and the chapter marks. */
  const layers = () => `
    <div class="world" aria-hidden="true"><div class="world-canvas"></div><div class="world-dark"></div></div>
    <ol class="world-marks" aria-hidden="true">${KEYS.map(k => `<li data-mark="${k}">${CHAPTERS[k].no}</li>`).join('')}</ol>`;

  function mount(root) {
    const world = root.querySelector('.world');
    const dark = world.querySelector('.world-dark');
    const marks = Object.fromEntries([...root.querySelectorAll('[data-mark]')].map(m => [m.dataset.mark, m]));
    const blocks = [...root.querySelectorAll('[data-scene]')];
    document.body.classList.add('in-world');

    /** Where the walk is: scene index, progress through it (0–1), darkness at a seam. */
    const timeline = () => {
      const vh = innerHeight, mid = vh * 0.5;
      // A scene runs from its first block's top to the next scene's first block's top.
      const starts = [];
      blocks.forEach((b, n) => {
        if (n && b.dataset.scene === blocks[n - 1].dataset.scene) return;
        starts.push({ key: b.dataset.scene, top: n ? b.getBoundingClientRect().top - mid : -Infinity });
      });
      let s = starts.length - 1;
      while (s > 0 && starts[s].top > 0) s--;
      const from = s ? starts[s].top : -scrollY; // distances from now, in px
      const to = s + 1 < starts.length ? starts[s + 1].top : root.getBoundingClientRect().bottom - vh;
      const t = Math.min(1, Math.max(0, -from / Math.max(1, to - from)));
      const nearest = Math.min(...starts.slice(1).map(x => Math.abs(x.top)));
      const d = 1 - Scroll.smoothstep(Math.min(1, nearest / (vh * SEAM)));
      return { i: KEYS.indexOf(starts[s].key), key: starts[s].key, t, dark: d };
    };

    // Marks and the flat fallback follow the same timeline as the 3D.
    let shown = '', flat = true;
    const follow = () => {
      const now = timeline();
      if (now.key !== shown) {
        shown = now.key;
        Object.entries(marks).forEach(([k, m]) => m.classList.toggle('on', k === now.key));
        if (flat) world.style.backgroundImage = `url("assets/scenes/${now.key}.webp")`;
      }
      if (flat) dark.style.opacity = String(now.dark);
    };
    Scroll.start();
    const unFollow = Scroll.onFrame(follow);
    const unReveal = watchReveals(root);

    let disposeScene = null, gone = false;
    if (supported()) {
      import(new URL('js/photo3d/index.js?v=5', document.baseURI).href)
        .then(m => m.mount(world.querySelector('.world-canvas'), KEYS, timeline))
        .then(dispose => {
          if (gone) return dispose();
          disposeScene = dispose;
          flat = false;
          dark.style.opacity = '0';
          world.classList.add('ready');
        })
        .catch(err => console.warn('3D world unavailable, showing the photographs flat.', err));
    }

    return () => {
      gone = true;
      unFollow();
      unReveal();
      disposeScene?.();
      Scroll.stop();
      document.body.classList.remove('in-world');
    };
  }

  return { supported, chapter, layers, mount };
})();
