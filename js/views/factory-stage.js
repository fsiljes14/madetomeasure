/* Factory stage — the front page hero as a walk through the archive photographs of
 * the mill, each one lifted into 3D from its depth map (js/photo3d/). This file owns
 * the HTML (framed canvas, newspaper captions) and the chapter list, which the 3D
 * module reads too. Without WebGL, with reduced motion, or if three.js can't load,
 * the page falls back to the layered DepthStage. Same interface as DepthStage. */
window.FactoryStage = (() => {
  // scene: the photo (assets/scenes/<scene>.*); at: its slice of the scroll; caption: when
  // its cutting is on screen. Scene windows tile 0–1; neighbours dissolve at the seams.
  const CHAPTERS = [
    { key: 'intro', caption: [0, 0.06] },
    { key: 'hall', scene: 'hall', at: [0, 0.2], caption: [0.08, 0.17], no: 'I', kicker: 'The Mill', title: 'Made the old way.',
      dek: 'A hall of wooden looms, light from high windows, and people who knew who each cloth was for.' },
    { key: 'light', scene: 'light', at: [0.2, 0.4], caption: [0.23, 0.37], no: 'II', kicker: 'The Loom', title: 'Long-staple cotton, woven tight.',
      dek: 'Every shirt starts as thread, woven dense enough to hold its shape for years.' },
    { key: 'hands', scene: 'hands', at: [0.4, 0.58], caption: [0.43, 0.55], no: 'III', kicker: 'The Weaver', title: 'Every thread through a hand.',
      dek: 'Our cloth is checked by eye and by touch before anyone cuts it.' },
    { key: 'ledger', scene: 'ledger', at: [0.58, 0.76], caption: [0.61, 0.73], no: 'IV', kicker: 'The Ledger', title: 'Cut to your three measures.',
      dek: 'Back width, waist and biceps, written down for one person. No S, M or L.' },
    { key: 'yarn', scene: 'yarn', at: [0.76, 1], caption: [0.79, 0.88], no: 'V', kicker: 'The Workroom', title: 'Sewn one by one.',
      dek: 'One person sews your shirt from first seam to woven side label.' },
    // The close: no scene of its own, it sits over the last one.
    { key: 'close', caption: [0.91, 1.01], no: 'VI', kicker: 'Dispatch', title: 'Made for one person: you.',
      dek: 'Folded in tissue, boxed to keep, shipped from Europe. Remade free if it isn’t perfect.', cta: true },
  ];

  function supported() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
  }

  const caption = c => c.key === 'intro' ? `
    <div class="fx-intro" data-chapter="intro">
      <h1 class="fx-title">You are<br>not a size.</h1>
      <p class="fx-cue">Scroll to walk through the factory <span aria-hidden="true">↓</span></p>
    </div>` : `
    <article class="fx-caption" data-chapter="${c.key}">
      <p class="fx-kicker"><span>No. ${c.no}</span> · ${c.kicker}</p>
      <h2 class="fx-headline">${c.title}</h2>
      <p class="fx-dek">${c.dek}</p>
      ${c.cta ? '<a class="btn btn-red fx-cta" href="#/create">Find your fit <span aria-hidden="true">→</span></a>' : ''}
    </article>`;

  /** apron: the spec strip, shown as an ordinary band under the stage. */
  const markup = apron => `
    <section class="factory" id="front" aria-label="A walk through the mill in archive photographs, from the looms to the box">
      <div class="factory-pin">
        <div class="factory-frame">
          <div class="factory-canvas" aria-hidden="true"></div>
          ${CHAPTERS.map(caption).join('')}
          <ol class="fx-progress" aria-hidden="true">${CHAPTERS.slice(1).map(c => `<li data-dot="${c.key}">${c.no}</li>`).join('')}</ol>
        </div>
      </div>
    </section>
    <section class="front-strip-wrap"><div class="container">${apron}</div></section>`;

  function mount(root, apron) {
    const stage = root.querySelector('.factory');
    const frame = stage.querySelector('.factory-frame');
    const { range } = Scroll;
    const fitMast = () => stage.style.setProperty('--mast', `${document.querySelector('.site-header').offsetHeight}px`);
    fitMast();
    window.addEventListener('resize', fitMast);

    // Captions: each fades and rises in at the start of its window and out at the end.
    const els = CHAPTERS.map(c => ({ ...c, el: stage.querySelector(`[data-chapter="${c.key}"]`), dot: stage.querySelector(`[data-dot="${c.key}"]`) }));
    Scroll.start();
    const unDrive = Scroll.drive(stage, p => {
      els.forEach(({ caption: [a, b], el }) => {
        const fade = 0.025;
        const fadeIn = a === 0 ? 1 : range(p, a - fade, a + fade); // the intro is up from the first frame
        const o = Math.min(fadeIn, 1 - range(p, b - fade, b + fade));
        el.style.opacity = String(o);
        el.style.transform = `translate3d(0, ${(1 - o) * 18}px, 0)`;
        el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      });
      // Exactly one chapter mark is lit: the last chapter to have started — with its
      // scene, or (the close, which has none) with its caption.
      const marked = els.filter(c => c.dot);
      const current = marked.filter(c => p >= (c.at ? c.at[0] : c.caption[0])).pop();
      marked.forEach(c => c.dot.classList.toggle('on', c === current));
    });

    let disposeScene = null, teardownFallback = null, gone = false;
    import(new URL('js/photo3d/index.js?v=4', document.baseURI).href)
      .then(m => m.mount(frame.querySelector('.factory-canvas'), stage))
      .then(dispose => {
        if (gone) return dispose();
        disposeScene = dispose;
        frame.classList.add('ready');
      })
      .catch(err => { // three.js unreachable or WebGL failed: swap in the layered stage
        console.warn('3D factory unavailable, using the layered hero.', err);
        if (gone) return;
        unDrive();
        stage.nextElementSibling.remove();
        stage.outerHTML = DepthStage.markup(apron);
        teardownFallback = DepthStage.mount(root);
      });

    return () => {
      gone = true;
      unDrive();
      disposeScene?.();
      teardownFallback?.();
      Scroll.stop();
      window.removeEventListener('resize', fitMast);
    };
  }

  return { CHAPTERS, supported, markup, mount };
})();
