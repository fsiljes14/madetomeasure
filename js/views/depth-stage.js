/* Depth stage — the front page hero as a pinned scene inside a framed print:
 * the workshop hall (far), the headline, and the model in the navy t-shirt (near).
 * Scrolling turns the model a full 360°, then tailor's lines draw the three measures
 * on the shirt. The model passes in front of the headline, which makes the frame read
 * as space. At the end a paper "apron" carrying the spec strip climbs in front, just far
 * enough to show the strip: the last frame is the scene with the strip below it. */
window.DepthStage = (() => {
  // Beats, as windows of the stage's scroll progress (0–1):
  // 0.00–0.45  the hall settles from 1.12× and drifts back
  // 0.00–0.40  the model rises and settles; 0.04–0.42 he turns a full 360°
  // 0.05–0.50  the headline tightens its tracking
  // 0.30–0.48  the side copy and stamp arrive
  // 0.44–0.64  back width, biceps, waist: each line draws, then its label
  // 0.74–1.00  exit: the hall blurs, the apron rises with the strip
  const BEATS = {
    settle: [0, 0.45], rise: [0, 0.4], turn: [0.04, 0.42], title: [0.05, 0.5], copy: [0.3, 0.48],
    back: [0.44, 0.52], biceps: [0.5, 0.58], waist: [0.56, 0.64], exit: [0.74, 1],
  };
  // Tailor's lines in the front frame's own pixels (560×1024), measured on the shirt.
  // Labels sit outside the body: right of it, or left of the sleeve and dropped below it
  // (ly) so they clear the headline.
  const MEASURES = [
    { key: 'back', label: 'Back width', value: '46 cm', x1: 148, x2: 420, y: 350, lx: 446, ly: 0, anchor: 'start' },
    { key: 'biceps', label: 'Biceps', value: '33 cm', x1: 113, x2: 168, y: 445, lx: 100, ly: 64, anchor: 'end' },
    { key: 'waist', label: 'Waist', value: '88 cm', x1: 170, x2: 388, y: 600, lx: 414, ly: 0, anchor: 'start' },
  ];
  const model = angle => Viewer.src('men', {}, 'navy', angle);

  const measureSvg = () => `
    <svg class="depth-measures" viewBox="0 0 560 1024" aria-hidden="true">${MEASURES.map(m => `
      <g data-measure="${m.key}">
        <line class="m-line" x1="${m.x1}" y1="${m.y}" x2="${m.x2}" y2="${m.y}" pathLength="1"/>
        <line class="m-tick" x1="${m.x1}" y1="${m.y - 12}" x2="${m.x1}" y2="${m.y + 12}"/>
        <line class="m-tick" x1="${m.x2}" y1="${m.y - 12}" x2="${m.x2}" y2="${m.y + 12}"/>
        <text class="m-label" x="${m.lx}" y="${m.y + m.ly - 6}" text-anchor="${m.anchor}">${m.label}</text>
        <text class="m-value" x="${m.lx}" y="${m.y + m.ly + 26}" text-anchor="${m.anchor}">${m.value}</text>
      </g>`).join('')}
    </svg>`;

  /** apron: markup carried on the paper that rises at the end (the spec strip). */
  const markup = apron => `
    <section class="depth" id="front" aria-label="You are not a size: a model in the navy made-to-measure t-shirt, in an old textile workshop">
      <div class="depth-pin">
        <div class="depth-frame">
          <div class="depth-layer" data-layer="hall"><img src="assets/depth/workshop.webp" alt="" aria-hidden="true" fetchpriority="high" decoding="async"></div>
          <h1 class="depth-title" data-layer="title">You are<br>not a size.</h1>
          <div class="depth-copy" data-layer="copy">
            <p>Made-to-Measure T-Shirts.</p><p>Cut to Your Measurements.</p><p>Sewn One by One.</p>
            <span class="stamp depth-stamp">Made to<br>Measure<small>Est. 2026</small></span>
          </div>
          <div class="depth-model" data-layer="model">
            ${Viewer.FRAMES.map(f => `<img src="${model(f.angle)}" alt="" class="${f.mirror ? 'mirror' : ''}" decoding="async">`).join('')}
            ${measureSvg()}
          </div>
          <p class="depth-cue" data-layer="cue">Scroll <span aria-hidden="true">↓</span></p>
        </div>
        <div class="depth-apron" data-layer="apron"><div class="container">${apron}</div></div>
      </div>
    </section>`;

  /** Wire the stage inside root. Returns a teardown for the router. */
  function mount(root) {
    const { lerp, range, easeOutCubic: ease } = Scroll;
    const stage = root.querySelector('.depth');
    const L = Object.fromEntries([...stage.querySelectorAll('[data-layer]')].map(el => [el.dataset.layer, el]));
    const frames = [...L.model.querySelectorAll('img')];
    const measures = Object.fromEntries([...stage.querySelectorAll('[data-measure]')].map(g => [g.dataset.measure, g]));
    const set = (name, y, scale = 1, opacity = 1) => {
      L[name].style.transform = `translate3d(0, ${y}vh, 0) scale(${scale})`;
      L[name].style.opacity = String(opacity);
    };
    // The frame sits under the masthead, whose height changes with the layout.
    const fitMast = () => stage.style.setProperty('--mast', `${document.querySelector('.site-header').offsetHeight}px`);
    fitMast();
    window.addEventListener('resize', fitMast);

    // Turn the model: the two frames around `deg`. The dissolve is narrower than the viewer's,
    // because scrolling can stop anywhere and a held half-fade reads as a double exposure.
    const turn = deg => {
      const [a, b, t] = Viewer.bracket(deg);
      const k = Scroll.smoothstep(range(t, 0.45, 0.55));
      // b fades in over a; in the second half a fades out too, so no edge of it peeks past b.
      const under = k < 0.5 ? 1 : (1 - k) * 2;
      frames.forEach((im, i) => {
        im.style.opacity = i === a ? under : i === b ? k : 0;
        im.style.zIndex = i === b ? 2 : i === a ? 1 : 0;
      });
    };

    Scroll.start();
    const unsubscribe = Scroll.drive(stage, (p, rect, vh) => {
      const w = name => range(p, ...BEATS[name]); // progress inside one beat
      const exit = w('exit');

      set('hall', lerp(0, -4, p) - exit * 4, lerp(1.12, 1, ease(w('settle'))) + exit * 0.05);
      L.hall.style.filter = `brightness(${lerp(0.82, 0.68, exit)}) blur(${1.5 + exit * 4}px)`;

      const t = ease(w('title'));
      set('title', lerp(0, 3, t) - exit * 6, lerp(1.04, 1, t));
      L.title.style.letterSpacing = `${lerp(0.06, -0.005, t)}em`;

      const rise = ease(w('rise'));
      set('model', lerp(10, 0, rise) - exit * 4, lerp(1.06, 1, rise));
      turn(360 * Scroll.smoothstep(w('turn')));

      // Each measure: the line draws across its first 70%, the label fades in over the rest.
      MEASURES.forEach(m => {
        const q = w(m.key), g = measures[m.key];
        g.style.setProperty('--draw', String(1 - ease(range(q, 0, 0.7))));
        g.style.opacity = q > 0 ? '1' : '0';
        g.querySelectorAll('text').forEach(tx => { tx.style.opacity = String(range(q, 0.5, 1)); });
      });

      const copy = ease(w('copy'));
      set('copy', lerp(5, 0, copy) - exit * 6, 1, copy * (1 - range(exit, 0, 0.5))); // clears before the apron reaches it
      set('cue', 0, 1, 1 - range(p, 0, 0.06));

      // The apron stops where its strip is fully in view (it can't rise past the top).
      const rest = Math.max(0, 100 - (L.apron.firstElementChild.offsetHeight + 28) / vh * 100);
      set('apron', lerp(100, rest, ease(exit)));
    });

    return () => { unsubscribe(); Scroll.stop(); window.removeEventListener('resize', fitMast); };
  }

  return { markup, mount };
})();
