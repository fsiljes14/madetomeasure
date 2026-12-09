/* Viewer — continuous 360° turntable of a model wearing the configured t-shirt.
 * Frames come from one turnaround sheet per configuration (same model in every
 * angle). Dragging turns the model smoothly by cross-fading the two nearest
 * frames; releasing eases to the closest real frame. */
const Viewer = (() => {
  // ¾ and side frames all face frame-right (normalised in tools/split_sheets.py);
  // mirrored copies cover the other half of the turn.
  const FRAMES = [
    { deg: 0, angle: 'front', label: 'Front' },
    { deg: 45, angle: 'q34', label: '¾' },
    { deg: 90, angle: 'side', label: 'Side' },
    { deg: 180, angle: 'back', label: 'Back' },
    { deg: 270, angle: 'side', label: 'Side', mirror: true },
    { deg: 315, angle: 'q34', label: '¾', mirror: true },
  ];
  const DEG_PER_PX = 0.55;

  // Cutout frames (transparent background, see tools/cutout_turntable.py) sit on the
  // factory backdrop drawn by CSS; the studio .jpg is the fallback.
  function src(gender, fit, colour, angle = 'front', ext = 'webp') {
    return `assets/turntable/${gender}-${fit.sleeve || 'short'}-${fit.ease || 'regular'}-${fit.length || 'regular'}-${angle}-${colour}.${ext}`;
  }
  const wrap = d => ((d % 360) + 360) % 360;

  // The two frames around angle d and the blend factor between them.
  function bracket(d) {
    d = wrap(d);
    for (let i = 0; i < FRAMES.length; i++) {
      const a = FRAMES[i], b = FRAMES[(i + 1) % FRAMES.length];
      const end = b.deg === 0 ? 360 : b.deg;
      if (d >= a.deg && d < end) return [i, (i + 1) % FRAMES.length, (d - a.deg) / (end - a.deg)];
    }
    return [0, 1, 0];
  }

  function mount(el) {
    el.innerHTML = `
      <div class="tt-photos">${FRAMES.map(f => `<img alt="" class="${f.mirror ? 'mirror' : ''}" draggable="false">`).join('')}</div>
      <button class="tt-arrow prev" aria-label="Turn left">‹</button>
      <button class="tt-arrow next" aria-label="Turn right">›</button>
      <div class="tt-dots">${FRAMES.map((f, i) => `<button data-i="${i}" aria-label="${f.label} view"></button>`).join('')}</div>`;
    const imgs = [...el.querySelectorAll('.tt-photos img')];
    const dots = [...el.querySelectorAll('.tt-dots button')];
    let deg = 0, target = null, state = null, key = '', raf = 0;

    // Show the blend for the current angle: frame a underneath, b fading in on top.
    function paint() {
      const [a, b, t] = bracket(deg);
      // Short dissolve in the middle of each step: frames stay crisp most of the way
      // and swap quickly, which reads as turning rather than as a double exposure.
      const k = Math.min(1, Math.max(0, (t - 0.38) / 0.24));
      const fade = k * k * (3 - 2 * k);
      imgs.forEach((im, i) => {
        im.style.opacity = i === a ? 1 : i === b ? fade : 0;
        im.style.zIndex = i === b ? 2 : i === a ? 1 : 0;
      });
      const near = t < 0.5 ? a : b;
      dots.forEach((d, i) => d.classList.toggle('on', i === near));
    }
    // Ease towards a target angle (after release, arrows or dots).
    function animate() {
      cancelAnimationFrame(raf);
      const step = () => {
        const diff = ((target - deg + 540) % 360) - 180;
        if (Math.abs(diff) < 0.4) { deg = target; target = null; paint(); return; }
        deg += diff * 0.16;
        paint();
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    const goTo = d => { target = wrap(d); animate(); };
    const nearestFrame = d => FRAMES.reduce((best, f) => {
      const dist = Math.abs(((f.deg - wrap(d) + 540) % 360) - 180);
      return dist < best.dist ? { f, dist } : best;
    }, { f: FRAMES[0], dist: 999 }).f.deg;

    // Swap the whole frame set once all six are loaded, so nothing flashes.
    function load() {
      const k = JSON.stringify(state);
      if (k === key) return;
      key = k;
      const urls = FRAMES.map(f => src(state.gender, state.fit, state.colour, f.angle));
      const tryLoad = u => new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(u); im.onerror = fail; im.src = u; });
      Promise.all(urls.map(u => tryLoad(u)
        .catch(() => tryLoad(u.replace(/\.webp$/, '.jpg')))     // no cutout yet: studio frame
        .catch(() => UI.studio(state.gender, state.colour))      // shot not produced yet
      )).then(ready => {
        if (k !== key) return;
        ready.forEach((u, i) => { imgs[i].src = u; imgs[i].alt = `Model wearing the t-shirt, ${FRAMES[i].label.toLowerCase()} view`; });
        el.classList.add('ready');
        paint();
      });
    }

    // Drag to turn — mouse and touch; vertical page scrolling still works on phones.
    let x0 = null;
    el.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      x0 = e.clientX; target = null; cancelAnimationFrame(raf);
      el.setPointerCapture(e.pointerId); el.classList.add('dragging');
    });
    el.addEventListener('pointermove', e => {
      if (x0 === null) return;
      deg = wrap(deg - (e.clientX - x0) * DEG_PER_PX);
      x0 = e.clientX;
      paint();
    });
    const end = () => { if (x0 === null) return; x0 = null; el.classList.remove('dragging'); goTo(nearestFrame(deg)); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    const stepTo = dir => {
      const cur = FRAMES.findIndex(f => f.deg === nearestFrame(target ?? deg));
      goTo(FRAMES[(cur + dir + FRAMES.length) % FRAMES.length].deg);
    };
    el.querySelector('.prev').addEventListener('click', () => stepTo(-1));
    el.querySelector('.next').addEventListener('click', () => stepTo(1));
    el.querySelector('.tt-dots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goTo(FRAMES[+b.dataset.i].deg); });

    paint();
    return { set(next) { state = next; load(); } };
  }

  // FRAMES and bracket are shared with the front-page depth stage, which turns the model by scroll.
  return { mount, src, FRAMES, bracket };
})();
