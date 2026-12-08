/* Sizing — the size engine. Three body measures (back width, waist, biceps)
 * place every customer in one of 24 sizes; garment = body + ease for the fit.
 * Grid, population model and derivation rules adapted from the JMP Tee size engine. */
const Sizing = (() => {
  const BACK_NAMES = ['S', 'M', 'L', 'XL'];
  const WAIST_NAMES = ['Lean', 'Regular', 'Full'];
  const BICEPS_NAMES = ['Standard', 'Strong'];

  // Band edges in cm. Waist and biceps bands depend on the back band.
  const DEFAULT_GRID = {
    back: [38, 42, 46, 50, 56],                                           // 5 edges -> 4 back bands
    waist: [[64, 76, 86, 100], [70, 84, 94, 108], [76, 90, 102, 118], [82, 98, 110, 132]], // 4 edges -> 3 waist bands
    biceps: [[24, 29, 34], [26, 31, 36], [28, 33, 39], [30, 35, 44]],     // 3 edges -> 2 biceps bands
  };
  const RANGES = { back: [34, 60], waist: [60, 140], biceps: [22, 46] }; // drag limits
  const GAP = 2; // minimum distance between two edges (cm)

  // Chest ease per fit; every other ease row is derived from it.
  const FITS = {
    slim: { name: 'Slim', ease: 4, note: 'Close to the body.' },
    regular: { name: 'Regular', ease: 10, note: 'Easy, as a tee should sit.' },
    relaxed: { name: 'Relaxed', ease: 16, note: 'Roomy through body and sleeve.' },
  };
  const FIT_INDEX = { slim: 0, regular: 1, relaxed: 2 };

  const clone = o => JSON.parse(JSON.stringify(o));
  const r05 = v => Math.round(v * 2) / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Find the band index for value v given ascending edges; flags if outside the grid.
  function band(edges, v, flags, what) {
    const i = edges.findIndex((e, k) => k > 0 && v < e) - 1;
    if (i >= 0) return i;
    flags.push(`${what} outside grid`);
    return v < edges[0] ? 0 : edges.length - 2;
  }

  /* m = { back, waist, biceps } in cm -> { no (1..24), code, label, back, waist, biceps, flags } */
  function sizeFor(m, grid = DEFAULT_GRID) {
    const flags = [];
    const b = band(grid.back, m.back, flags, 'back');
    const w = band(grid.waist[b], m.waist, flags, 'waist');
    const c = band(grid.biceps[b], m.biceps, flags, 'biceps');
    const no = b * 6 + w * 2 + c + 1;
    return {
      no, back: b, waist: w, biceps: c, flags,
      code: `${BACK_NAMES[b]}-${WAIST_NAMES[w][0]}${c ? '+' : ''}`,
      label: `${BACK_NAMES[b]} · ${WAIST_NAMES[w]} · ${BICEPS_NAMES[c]} arm`,
    };
  }

  // Inverse of `no`: band indexes for a size number.
  const bandsOf = no => { const i = no - 1; return { back: Math.floor(i / 6), waist: Math.floor((i % 6) / 2), biceps: i % 2 }; };

  // The three engine measures from a full 17-measure profile.
  const fromProfile = m => ({ back: m.shoulderToShoulder, waist: m.waist, biceps: m.biceps });

  /* Seeded population of 500 simulated customers with realistic correlations:
   * waist grows with back width, biceps with both. */
  function rng(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const POPULATION = (() => {
    const rand = rng(20261207);
    const gauss = () => { let u = 0; while (!u) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); };
    const pop = [];
    for (let i = 0; i < 500; i++) {
      const back = clamp(46 + gauss() * 3.6, 36, 58.5);
      const waist = clamp(88 + (back - 46) * 2.5 + gauss() * 9.5, 62, 136);
      const biceps = clamp(31.5 + (back - 46) * 0.55 + (waist - 88) * 0.05 + gauss() * 2.2, 23, 45);
      pop.push({ back: +back.toFixed(1), waist: +waist.toFixed(1), biceps: +biceps.toFixed(1) });
    }
    return pop;
  })();

  /* Body -> garment. Measured rows come straight from the three measures; derived rows
   * use standard body proportions. Ease is a fixed [slim, regular, relaxed] triple
   * or a function of the fit's chest ease E. */
  const ROWS = [
    { k: 'chest', l: 'Chest', src: 'd', f: 'Chest = 2.15 × back + 0.2 × (waist − 88)', body: (m) => 2.15 * m.back + 0.2 * (m.waist - 88), ease: E => E },
    { k: 'waist', l: 'Waist', src: 'm', body: m => m.waist, ease: E => E + 4 },
    { k: 'hips', l: 'Hips', src: 'd', f: 'Hips = 0.6 × waist + 0.48 × chest', body: (m, d) => 0.6 * m.waist + 0.48 * d.chest, ease: E => E },
    { k: 'hem', l: 'Hem width', src: 'd', f: 'Hem = hips', body: (m, d) => d.hips, ease: E => E + 2 },
    { k: 'neck', l: 'Neck', src: 'd', f: 'Neck = 0.37 × chest + 3', body: (m, d) => 0.37 * d.chest + 3, ease: [4, 5, 6] },
    { k: 'back', l: 'Across back', src: 'm', body: m => m.back, ease: [1, 2, 4] },
    { k: 'shoulder', l: 'Shoulder to shoulder', src: 'd', f: 'Shoulder = back + 1.5', body: m => m.back + 1.5, ease: [0, 1, 3] },
    { k: 'biceps', l: 'Biceps', src: 'm', body: m => m.biceps, ease: E => 0.35 * E + 3 },
    { k: 'sleeve', l: 'Sleeve length', src: 'd', f: 'Short 19.5 · elbow 33 · long 60 + 0.6 × (back − 46)', body: (m, d, o) => SLEEVE[o.sleeve || 'short'](m), ease: [-1, 0, 1.5] },
    { k: 'length', l: 'Back length, HPS to hem', src: 'd', f: 'Length = 70 + 0.35 × (back − 45), ± 4 for hip / long', body: (m, d, o) => 70 + 0.35 * (m.back - 45) + (LENGTH[o.length] || 0), ease: [-1, 0, 1.5] },
    { k: 'armhole', l: 'Armhole depth', src: 'd', f: 'Armhole = chest ÷ 8 + 9.5', body: (m, d) => d.chest / 8 + 9.5, ease: E => 0.25 * E },
  ];

  // Style choices from the Fit step. Sleeve length is derived from back width (a proxy for frame).
  const SLEEVE = { short: () => 19.5, elbow: () => 33, long: m => 60 + 0.6 * (m.back - 46) };
  const LENGTH = { short: -4, regular: 0, long: 4 };

  /* m = { back, waist, biceps }, fit key, opts { length, sleeve } -> rows of { label, source, body, ease, garment, formula } */
  function garment(m, fit = 'regular', opts = {}) {
    const E = (FITS[fit] || FITS.regular).ease, d = {};
    return ROWS.map(r => {
      const body = r.src === 'm' ? m[r.k] : r05(r.body(m, d, opts));
      d[r.k] = body;
      const ease = r05(typeof r.ease === 'function' ? r.ease(E) : r.ease[FIT_INDEX[fit] ?? 1]);
      return { key: r.k, label: r.l, source: r.src === 'm' ? 'measured' : 'derived', formula: r.f || 'Your measure', body, ease, garment: +(body + ease).toFixed(1) };
    });
  }

  /* Move one edge inside its neighbours (keeping GAP) and the drag range; 0.5 cm steps. */
  function setEdge(edges, i, v, range) {
    const lo = i > 0 ? edges[i - 1] + GAP : range[0];
    const hi = i < edges.length - 1 ? edges[i + 1] - GAP : range[1];
    edges[i] = r05(clamp(v, lo, hi));
  }

  // Spread the inner edges evenly between the outer ones.
  function evenOut(grid) {
    const even = a => a.map((_, i) => r05(a[0] + (a[a.length - 1] - a[0]) * i / (a.length - 1)));
    return { back: even(grid.back), waist: grid.waist.map(even), biceps: grid.biceps.map(even) };
  }

  // The edited grid is a per-browser preference; fall back to the default if storage fails.
  const GRID_KEY = 'mtm.sizegrid';
  const validGrid = g => g && Array.isArray(g.back) && g.back.length === 5
    && Array.isArray(g.waist) && g.waist.length === 4 && Array.isArray(g.biceps) && g.biceps.length === 4;
  function loadGrid() {
    try { const g = JSON.parse(localStorage.getItem(GRID_KEY)); if (validGrid(g)) return g; } catch (e) { /* ignore */ }
    return clone(DEFAULT_GRID);
  }
  function saveGrid(g) { try { localStorage.setItem(GRID_KEY, JSON.stringify(g)); } catch (e) { /* ignore */ } }

  return {
    BACK_NAMES, WAIST_NAMES, BICEPS_NAMES, DEFAULT_GRID, RANGES, GAP, FITS, POPULATION,
    sizeFor, bandsOf, fromProfile, garment, setEdge, evenOut, clone, loadGrid, saveGrid,
  };
})();
