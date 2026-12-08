/* SizeMap — SVG drawings for the size engine: the back × waist map and the
 * biceps strips. Every band edge is draggable; onEdge(key, value) reports moves,
 * onPick(sizeNo) reports clicks on a cell. Keys: 'back:i', 'waist:b:i', 'biceps:b:i'. */
const SizeMap = (() => {
  const { RANGES, BACK_NAMES, WAIST_NAMES, POPULATION } = Sizing;
  const W = 800, H = 440, M = { l: 46, r: 14, t: 14, b: 40 };
  const PW = W - M.l - M.r, PH = H - M.t - M.b;
  const X = v => M.l + (v - RANGES.back[0]) / (RANGES.back[1] - RANGES.back[0]) * PW;
  const Y = v => M.t + (1 - (v - RANGES.waist[0]) / (RANGES.waist[1] - RANGES.waist[0])) * PH;
  const iX = x => RANGES.back[0] + (x - M.l) / PW * (RANGES.back[1] - RANGES.back[0]);
  const iY = y => RANGES.waist[0] + (1 - (y - M.t) / PH) * (RANGES.waist[1] - RANGES.waist[0]);
  const XA = v => M.l + (v - RANGES.biceps[0]) / (RANGES.biceps[1] - RANGES.biceps[0]) * PW;
  const iXA = x => RANGES.biceps[0] + (x - M.l) / PW * (RANGES.biceps[1] - RANGES.biceps[0]);
  const STRIP = 46; // height of one biceps strip

  const f1 = v => v.toFixed(1);
  // A draggable edge: a thin visible line plus a wide transparent hit line.
  const edge = (key, x1, y1, x2, y2, on) => `
    <g class="sm-edge ${on ? 'on' : ''}" data-k="${key}">
      <line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" class="sm-line"/>
      <line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" class="sm-hit"/>
    </g>`;

  function axes() {
    let t = '';
    for (let v = 35; v <= 60; v += 5) t += `<text x="${f1(X(v))}" y="${H - 16}" class="sm-tick" text-anchor="middle">${v}</text>`;
    for (let v = 60; v <= 140; v += 20) t += `<text x="${M.l - 8}" y="${f1(Y(v) + 4)}" class="sm-tick" text-anchor="end">${v}</text>`;
    t += `<text x="${M.l + PW}" y="${H - 2}" class="sm-axis" text-anchor="end">BACK WIDTH, CM →</text>`;
    t += `<text x="${M.l}" y="${M.t - 2}" class="sm-axis" dy="-2">↑ WAIST, CM</text>`;
    return t;
  }

  /* state: { grid, you, sel, sizes (per-customer size objects), active (edge key being dragged) } */
  function map(s) {
    const g = s.grid, sel = Sizing.bandsOf(s.sel);
    let cells = '', edges = '', labels = '';
    for (let b = 0; b < 4; b++) {
      const x0 = X(g.back[b]), x1 = X(g.back[b + 1]);
      for (let w = 0; w < 3; w++) {
        const y0 = Y(g.waist[b][w + 1]), y1 = Y(g.waist[b][w]);
        const isSel = sel.back === b && sel.waist === w;
        cells += `<rect class="sm-cell w${w} ${isSel ? 'sel' : ''}" data-size="${b * 6 + w * 2 + 1}" x="${f1(x0)}" y="${f1(y0)}" width="${f1(x1 - x0)}" height="${f1(y1 - y0)}"/>`;
        if (x1 - x0 > 46) labels += `<text class="sm-cell-l" x="${f1(x0 + 6)}" y="${f1(y0 + 14)}">${BACK_NAMES[b]}-${WAIST_NAMES[w][0]}</text>`;
      }
      g.waist[b].forEach((v, i) => { edges += edge(`waist:${b}:${i}`, x0, Y(v), x1, Y(v), s.active === `waist:${b}:${i}`); });
      labels += `<text class="sm-band" x="${f1((x0 + x1) / 2)}" y="${H - 28}" text-anchor="middle">${BACK_NAMES[b]}</text>`;
    }
    g.back.forEach((v, i) => { edges += edge(`back:${i}`, X(v), M.t, X(v), M.t + PH, s.active === `back:${i}`); });

    const dots = POPULATION.map((p, i) => {
      const z = s.sizes[i];
      // Cells cover both biceps bands, so highlight on back + waist only.
      const cls = z.flags.length ? 'out' : z.back === sel.back && z.waist === sel.waist ? 'sel' : '';
      return `<circle class="sm-dot ${cls}" cx="${f1(X(p.back))}" cy="${f1(Y(p.waist))}" r="2.4"/>`;
    }).join('');
    const you = `<g class="sm-you"><circle cx="${f1(X(s.you.back))}" cy="${f1(Y(s.you.waist))}" r="8"/>
      <circle cx="${f1(X(s.you.back))}" cy="${f1(Y(s.you.waist))}" r="2.6" class="core"/>
      <text x="${f1(X(s.you.back) + 12)}" y="${f1(Y(s.you.waist) - 8)}">YOU</text></g>`;
    return `<rect class="sm-bg" x="${M.l}" y="${M.t}" width="${PW}" height="${PH}"/>${cells}${labels}${dots}${edges}${you}${axes()}`;
  }

  function strips(s) {
    const g = s.grid, sel = Sizing.bandsOf(s.sel);
    let out = '';
    for (let b = 0; b < 4; b++) {
      const top = b * STRIP + 10, e = g.biceps[b];
      for (let c = 0; c < 2; c++) {
        const isSel = sel.back === b && sel.biceps === c;
        out += `<rect class="sm-cell w${c} ${isSel ? 'sel' : ''}" x="${f1(XA(e[c]))}" y="${top}" width="${f1(XA(e[c + 1]) - XA(e[c]))}" height="30"/>`;
      }
      out += `<text class="sm-band" x="${M.l - 12}" y="${top + 20}" text-anchor="end">${BACK_NAMES[b]}</text>`;
      POPULATION.forEach((p, i) => {
        if (s.sizes[i].back !== b) return;
        const jitter = ((i * 7919) % 22) + 4; // stable pseudo-random spread inside the strip
        out += `<circle class="sm-dot ${s.sizes[i].no === s.sel ? 'sel' : ''}" cx="${f1(XA(p.biceps))}" cy="${top + jitter}" r="2"/>`;
      });
      e.forEach((v, i) => { out += edge(`biceps:${b}:${i}`, XA(v), top - 4, XA(v), top + 34, s.active === `biceps:${b}:${i}`); });
      if (s.you && Sizing.sizeFor(s.you, g).back === b) {
        out += `<g class="sm-you"><circle cx="${f1(XA(s.you.biceps))}" cy="${top + 15}" r="7"/><circle cx="${f1(XA(s.you.biceps))}" cy="${top + 15}" r="2.4" class="core"/></g>`;
      }
    }
    for (let v = 25; v <= 45; v += 5) out += `<text x="${f1(XA(v))}" y="${4 * STRIP + 22}" class="sm-tick" text-anchor="middle">${v}</text>`;
    out += `<text x="${M.l + PW}" y="${4 * STRIP + 36}" class="sm-axis" text-anchor="end">BICEPS, CM →</text>`;
    return out;
  }
  const stripsHeight = 4 * STRIP + 40;

  /* Wire dragging on an <svg>. Pointer capture sits on the svg itself because its
   * children are re-rendered while dragging. */
  function bindDrag(svg, kind, { onEdge, onPick, onActive }) {
    const toLocal = e => {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    };
    let key = null;
    svg.addEventListener('pointerdown', e => {
      const ed = e.target.closest('.sm-edge');
      if (!ed) { const c = e.target.closest('[data-size]'); if (c && onPick) onPick(+c.dataset.size); return; }
      key = ed.dataset.k; svg.setPointerCapture(e.pointerId); onActive(key); e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (!key) return;
      const p = toLocal(e);
      const v = key.startsWith('back') ? iX(p.x) : key.startsWith('waist') ? iY(p.y) : iXA(p.x);
      onEdge(key, v);
    });
    const end = () => { if (key) { key = null; onActive(null, true); } };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  return { map, strips, bindDrag, W, H, stripsHeight };
})();
