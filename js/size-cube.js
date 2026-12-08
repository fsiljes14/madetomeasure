/* SizeCube — the 24 sizes as blocks in one 3D space: back width (x, right),
 * waist (y, up) and biceps (z, depth). Orthographic projection drawn in plain SVG.
 * Drag to rotate; a click without dragging on a block reports onPick(sizeNo). */
const SizeCube = (() => {
  const { BACK_NAMES, WAIST_NAMES, POPULATION } = Sizing;
  const W = 900, H = 560, CX = W / 2, CY = H / 2 - 30, S = 172;
  // Drawn domain: tight around the default grid and the population (cm), so the
  // blocks fill the frame. Narrower than Sizing.RANGES, which only limits dragging.
  const RANGES = { back: [36, 59], waist: [62, 136], biceps: [23, 45] };
  const SPAN = { back: 1.25, waist: 0.85, biceps: 0.8 }; // half-length of each axis in model units
  const PI2 = Math.PI / 2;
  // Preset cameras [yaw, pitch]. Front = the flat back × waist map, side = biceps × waist.
  const VIEWS = { iso: [-0.62, 0.36], front: [0, 0], side: [PI2, 0], top: [0, PI2] };

  const f1 = v => v.toFixed(1);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const norm = (k, v) => ((v - RANGES[k][0]) / (RANGES[k][1] - RANGES[k][0]) * 2 - 1) * SPAN[k];
  const pt = (back, waist, biceps) => [norm('back', back), norm('waist', waist), norm('biceps', biceps)];

  // Rotate a model point by the camera: yaw around the vertical axis, then pitch.
  // Returns [screenX, screenY, depth]; larger depth is closer to the viewer.
  function rot([x, y, z], v) {
    const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  }
  const proj = (p, v) => { const [x, y, z] = rot(p, v); return [CX + x * S, CY - y * S, z]; };
  const poly = pts => pts.map(p => `${f1(p[0])},${f1(p[1])}`).join(' ');

  // The four corners of one face of the box lo..hi, on `axis` at its low (-1) or high (+1) side.
  function faceCorners(lo, hi, axis, side) {
    const [u, w] = [0, 1, 2].filter(a => a !== axis);
    return [[lo[u], lo[w]], [hi[u], lo[w]], [hi[u], hi[w]], [lo[u], hi[w]]].map(([a, b]) => {
      const p = []; p[axis] = side < 0 ? lo[axis] : hi[axis]; p[u] = a; p[w] = b; return p;
    });
  }
  const FACES = [0, 1, 2].flatMap(axis => [[axis, -1], [axis, 1]]);
  const BOX_EDGES = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const corners = (lo, hi) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]);

  // The outer frame of the measurement space with ticks along three of its edges.
  function frame(v) {
    const lo = pt(RANGES.back[0], RANGES.waist[0], RANGES.biceps[0]);
    const hi = pt(RANGES.back[1], RANGES.waist[1], RANGES.biceps[1]);
    const c = corners(lo, hi).map(p => proj(p, v));
    let out = BOX_EDGES.map(([a, b]) => `<line class="sc-frame" x1="${f1(c[a][0])}" y1="${f1(c[a][1])}" x2="${f1(c[b][0])}" y2="${f1(c[b][1])}"/>`).join('');
    const tick = (p, label, cls = 'sm-tick') => { const [x, y] = proj(p, v); return `<text class="${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="middle" dy="4">${label}</text>`; };
    const [b0, b1] = RANGES.back, [w0, w1] = RANGES.waist, [c0, c1] = RANGES.biceps;
    const off = 0.12; // push tick labels just outside the frame
    const ticks = (k, step) => { const r = []; for (let t = Math.ceil(RANGES[k][0] / step) * step; t <= RANGES[k][1]; t += step) r.push(t); return r; };
    ticks('back', 5).forEach(t => { out += tick([norm('back', t), lo[1] - off, hi[2] + off], t); });
    ticks('waist', 20).forEach(t => { out += tick([lo[0] - off, norm('waist', t), hi[2] + off], t); });
    ticks('biceps', 5).forEach(t => { out += tick([hi[0] + off, lo[1] - off, norm('biceps', t)], t); });
    out += tick(pt(b1, w0, c1).map((q, i) => q + [0.05, -0.32, 0.25][i]), 'BACK WIDTH →', 'sm-axis');
    out += tick(pt(b0, w1, c1).map((q, i) => q + [-0.1, 0.16, 0.1][i]), '↑ WAIST', 'sm-axis');
    out += tick(pt(b1, w0, c0).map((q, i) => q + [0.25, -0.22, -0.1][i]), 'BICEPS →', 'sm-axis');
    return out;
  }

  /* state: { grid, you, sel, sizes, view: { yaw, pitch } } — same shape the flat SizeMap uses. */
  function render(s) {
    const g = s.grid, v = s.view;
    const boxes = [];
    for (let b = 0; b < 4; b++) for (let w = 0; w < 3; w++) for (let c = 0; c < 2; c++) {
      const lo = pt(g.back[b], g.waist[b][w], g.biceps[b][c]);
      const hi = pt(g.back[b + 1], g.waist[b][w + 1], g.biceps[b][c + 1]);
      const depth = rot(lo.map((q, i) => (q + hi[i]) / 2), v)[2];
      boxes.push({ no: b * 6 + w * 2 + c + 1, b, w, c, lo, hi, depth });
    }
    // Painter's order: blocks never overlap, so centre depth is a good enough sort.
    boxes.sort((a, z) => a.depth - z.depth);

    let blocks = '';
    for (const bx of boxes) {
      const sel = bx.no === s.sel ? 'sel' : '';
      for (const [axis, side] of FACES) {
        const n = [0, 0, 0]; n[axis] = side;
        if (rot(n, v)[2] <= 1e-6) continue; // back-facing
        const shade = axis === 1 ? 'top' : axis === 0 ? 'lat' : 'fr';
        blocks += `<polygon class="sc-face w${bx.w} c${bx.c} ${shade} ${sel}" data-size="${bx.no}" points="${poly(faceCorners(bx.lo, bx.hi, axis, side).map(p => proj(p, v)))}"/>`;
      }
    }

    // Selected block: full red outline (hidden edges dashed) so it reads through the others.
    const selBox = boxes.find(bx => bx.no === s.sel);
    let outline = '';
    if (selBox) {
      const c = corners(selBox.lo, selBox.hi).map(p => proj(p, v));
      outline = BOX_EDGES.map(([a, b]) => `<line class="sc-sel" x1="${f1(c[a][0])}" y1="${f1(c[a][1])}" x2="${f1(c[b][0])}" y2="${f1(c[b][1])}"/>`).join('');
      const [lx, ly] = proj([selBox.hi[0], selBox.hi[1], selBox.lo[2]], v);
      outline += `<text class="sc-sel-l" x="${f1(lx + 6)}" y="${f1(ly - 6)}">${BACK_NAMES[selBox.b]}-${WAIST_NAMES[selBox.w][0]}${selBox.c ? '+' : ''}</text>`;
    }

    // Customers, far to near; nearer dots are drawn a little larger for depth.
    const dots = POPULATION.map((p, i) => {
      const [x, y, z] = proj(pt(p.back, p.waist, p.biceps), v);
      const sz = s.sizes[i];
      return { x, y, z, cls: sz.flags.length ? 'out' : sz.no === s.sel ? 'sel' : '' };
    }).sort((a, z) => a.z - z.z)
      .map(d => `<circle class="sm-dot ${d.cls}" cx="${f1(d.x)}" cy="${f1(d.y)}" r="${f1(clamp(2.1 + d.z * 0.45, 1.2, 3.2))}"/>`).join('');

    // You, with a plumb line to the floor so the position reads in depth.
    const yp = pt(s.you.back, s.you.waist, s.you.biceps);
    const [yx, yy] = proj(yp, v), [fx, fy] = proj([yp[0], -SPAN.waist, yp[2]], v);
    const you = `<line class="sc-plumb" x1="${f1(yx)}" y1="${f1(yy)}" x2="${f1(fx)}" y2="${f1(fy)}"/>
      <ellipse class="sc-shadow" cx="${f1(fx)}" cy="${f1(fy)}" rx="6" ry="2.4"/>
      <g class="sm-you"><circle cx="${f1(yx)}" cy="${f1(yy)}" r="8"/><circle cx="${f1(yx)}" cy="${f1(yy)}" r="2.6" class="core"/>
      <line class="sc-tag" x1="${f1(yx - 6)}" y1="${f1(yy - 6)}" x2="${f1(yx - 22)}" y2="${f1(yy - 22)}"/>
      <text class="sc-you-l" x="${f1(yx - 25)}" y="${f1(yy - 25)}" text-anchor="end">YOU</text></g>`;

    return `${frame(v)}${blocks}${outline}${dots}${you}`;
  }

  /* Drag rotates the camera; a click that did not move picks the block under the pointer. */
  function bind(svg, view, { onPick, onChange }) {
    let drag = null;
    svg.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, target: e.target, moved: false };
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      view.yaw = drag.yaw + dx * 0.01;
      view.pitch = clamp(drag.pitch + dy * 0.01, -PI2, PI2);
      onChange();
    });
    svg.addEventListener('pointerup', () => {
      if (drag && !drag.moved) { const f = drag.target.closest && drag.target.closest('[data-size]'); if (f) onPick(+f.dataset.size); }
      drag = null;
    });
    svg.addEventListener('pointercancel', () => { drag = null; });
  }

  // Ease the camera to a preset view.
  function animateTo(view, name, onFrame) {
    const [ty, tp] = VIEWS[name], fy = view.yaw, fp = view.pitch, t0 = performance.now();
    // Take the short way round on yaw.
    const dyaw = ((ty - fy + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const step = now => {
      const t = Math.min(1, (now - t0) / 450), e = 1 - Math.pow(1 - t, 3);
      view.yaw = fy + dyaw * e; view.pitch = fp + (tp - fp) * e;
      onFrame();
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const initialView = () => ({ yaw: VIEWS.iso[0], pitch: VIEWS.iso[1] });
  return { render, bind, animateTo, initialView, VIEWS, W, H };
})();
