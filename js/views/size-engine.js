/* Size engine — how three measures become one of 24 sizes, and how a size becomes
 * a garment. Interactive: drag any band edge and the 500 simulated customers
 * (and you) are re-sized live. */
window.Views = window.Views || {};

Views.sizeEngine = root => {
  const { $, $$, esc } = UI;
  const { BACK_NAMES, WAIST_NAMES, BICEPS_NAMES, POPULATION, RANGES, FITS } = Sizing;

  // "You" comes from the saved draft's profile, or a reference body.
  const draft = Store.draft();
  const profileM = draft?.profile?.m || Measurements.estimate(178, 75, 'male');
  const st = {
    grid: Sizing.loadGrid(),
    you: Sizing.fromProfile(profileM),
    fit: FITS[draft?.fit?.ease] ? draft.fit.ease : 'regular',
    active: null, sizes: [], sel: 1,
    view: SizeCube.initialView(), mode: 'cube',
  };
  const recompute = () => { st.sizes = POPULATION.map(p => Sizing.sizeFor(p, st.grid)); };
  recompute();
  st.sel = Sizing.sizeFor(st.you, st.grid).no;

  const f = v => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  const range = (a, b) => `${f(a)}–${f(b)}`;
  const pct = n => `${(n / POPULATION.length * 100).toFixed(1)}%`;

  root.innerHTML = `
    <section class="paper-page engine">
      <div class="container">
        <div class="np-lead">
          <header class="np-head">
            <p class="np-kicker">Section B · The Size Engine</p>
            <h1 class="np-title">Twenty-four sizes.<br>Three measures.</h1>
            <p class="np-dek">Off-the-peg sizing asks you to fit a letter. Ours starts from your body: three measures decide the block, the rest is calculated, and every value is cut to you.</p>
          </header>
          <figure class="np-photo">
            <img src="assets/vintage/ledger.jpg" alt="A tailor's desk with quill, ink and pages of handwritten measurements">
            <figcaption>The pattern-cutter's ledger. The arithmetic is old; we just do it faster.</figcaption>
          </figure>
        </div>

        <div class="np-cols three">
          <article><span class="np-num">01</span><h3>Three measures</h3>
            <p><b>Back width</b>, shoulder tip to shoulder tip. <b>Waist</b>, round the middle, tape level. <b>Biceps</b>, round the relaxed upper arm. These three carry most of what makes a t-shirt fit or fail.</p></article>
          <article><span class="np-num">02</span><h3>Twenty-four blocks</h3>
            <p>Four back bands (S, M, L, XL) × three waist bands (Lean, Regular, Full) × two arm bands (Standard, Strong). Waist and arm bands move with the back band, because bodies do.</p></article>
          <article><span class="np-num">03</span><h3>Body + ease = garment</h3>
            <p>Your block gives the pattern. Then each dimension is your body plus the ease of the fit you choose: <b>Slim +4</b>, <b>Regular +10</b>, <b>Relaxed +16 cm</b> at the chest.</p></article>
        </div>

        <div class="engine-grid">
          <div class="engine-left">
            <div class="segmented engine-view" id="eview"><button data-v="cube" class="on">3D</button><button data-v="flat">Flat · edit bands</button></div>
            <div class="np-box" id="ecubebox">
              <div class="np-box-h"><span>Back × waist × biceps</span>
                <span class="engine-legend"><i class="lg-dot"></i>Customer <i class="lg-you"></i>You</span></div>
              <svg id="ecube" class="sm-svg sc-svg" viewBox="0 0 ${SizeCube.W} ${SizeCube.H}" aria-label="Size space: back width, waist and biceps in 3D"></svg>
              <div class="sc-foot">
                <p class="np-cap">Drag to turn the space. Click a block to inspect it.</p>
                <div class="segmented sc-views" id="ecam">${['iso', 'front', 'side', 'top'].map(k => `<button data-v="${k}">${k === 'iso' ? '3D' : k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
              </div>
            </div>
            <div class="engine-flat" id="eflat" hidden>
            <div class="np-box">
              <div class="np-box-h"><span>Back width × waist</span>
                <span class="engine-legend"><i class="lg-dot"></i>Customer <i class="lg-you"></i>You</span></div>
              <svg id="emap" class="sm-svg" viewBox="0 0 ${SizeMap.W} ${SizeMap.H}" aria-label="Size map: back width against waist"></svg>
              <p class="np-cap">Drag a line to move a size boundary. Click a block to inspect it.</p>
            </div>
            <div class="np-box">
              <div class="np-box-h"><span>Biceps</span><span class="faint">Standard and strong arm, per back band</span></div>
              <svg id="estrips" class="sm-svg" viewBox="0 0 ${SizeMap.W} ${SizeMap.stripsHeight}" aria-label="Biceps bands per back band"></svg>
            </div>
            </div>
          </div>
          <aside class="engine-right">
            <div class="np-box" id="esel"></div>
            <div class="np-box">
              <div class="np-box-h"><span>Your measures</span><span class="faint">From your fit profile</span></div>
              <div id="eyou"></div>
            </div>
            <div class="engine-actions">
              <button class="btn" id="eEven">Even out</button>
              <button class="btn btn-solid" id="eReset">Reset</button>
            </div>
          </aside>
        </div>

        <div class="np-rule"></div>
        <div class="engine-tables">
          <div>
            <h2 class="np-h2">The size table</h2>
            <div class="table-wrap"><table class="np-table" id="etable">
              <thead><tr><th>No.</th><th>Code</th><th>Back</th><th>Waist</th><th>Biceps</th><th class="r">Customers</th></tr></thead>
              <tbody></tbody></table></div>
          </div>
          <div>
            <h2 class="np-h2">From your body to the cloth</h2>
            <div class="segmented" id="efit">${Object.entries(FITS).map(([k, v]) => `<button data-v="${k}">${v.name}</button>`).join('')}</div>
            <div class="table-wrap"><table class="np-table" id="egarment">
              <thead><tr><th>Dimension</th><th class="r">Body</th><th class="r">Ease</th><th class="r">Garment</th></tr></thead>
              <tbody></tbody></table></div>
            <p class="np-cap"><span class="src m">Measured</span> comes from your three measures, <span class="src d">Derived</span> from standard body proportions. Cm.</p>
          </div>
        </div>

        <details class="np-fine" id="efine">
          <summary>Fine-tune every boundary <span class="faint">33 values · cm · 0.5 steps · ${Sizing.GAP} cm minimum gap</span></summary>
          <div class="fine-grid" id="efgrid"></div>
        </details>
        <p class="np-cap">All ranges and the population of 500 customers are simulated and illustrative.</p>
      </div>
    </section>`;

  const mapSvg = $('#emap', root), stripSvg = $('#estrips', root), cubeSvg = $('#ecube', root);
  const drawCube = () => { cubeSvg.innerHTML = SizeCube.render(st); };

  function renderSel() {
    const b = Sizing.bandsOf(st.sel), g = st.grid, mine = Sizing.sizeFor(st.you, g);
    const n = st.sizes.filter(z => z.no === st.sel).length;
    $('#esel', root).innerHTML = `
      <div class="np-box-h"><span>Size ${st.sel} of 24</span>${mine.no === st.sel ? '<span class="stamp-sm">Yours</span>' : ''}</div>
      <p class="sel-code">${BACK_NAMES[b.back]}-${WAIST_NAMES[b.waist][0]}${b.biceps ? '+' : ''}</p>
      <p class="sel-label">${BACK_NAMES[b.back]} · ${WAIST_NAMES[b.waist]} · ${BICEPS_NAMES[b.biceps]} arm</p>
      <dl class="sel-dl">
        <dt>Back</dt><dd>${range(g.back[b.back], g.back[b.back + 1])} cm</dd>
        <dt>Waist</dt><dd>${range(g.waist[b.back][b.waist], g.waist[b.back][b.waist + 1])} cm</dd>
        <dt>Biceps</dt><dd>${range(g.biceps[b.back][b.biceps], g.biceps[b.back][b.biceps + 1])} cm</dd>
        <dt>Customers</dt><dd>${n} · ${pct(n)}</dd>
      </dl>
      ${mine.flags.length && mine.no === st.sel ? `<p class="np-cap warn">Your ${esc(mine.flags.join(', '))}: cut fully to measure.</p>` : ''}`;
  }

  function renderTable() {
    const counts = new Array(24).fill(0);
    st.sizes.forEach(z => counts[z.no - 1]++);
    const g = st.grid, mine = Sizing.sizeFor(st.you, g).no;
    $('#etable tbody', root).innerHTML = counts.map((n, i) => {
      const b = Sizing.bandsOf(i + 1);
      return `<tr data-size="${i + 1}" class="${i + 1 === st.sel ? 'sel' : ''} ${i + 1 === mine ? 'mine' : ''}">
        <td>${i + 1}</td><td><b>${BACK_NAMES[b.back]}-${WAIST_NAMES[b.waist][0]}${b.biceps ? '+' : ''}</b></td>
        <td>${range(g.back[b.back], g.back[b.back + 1])}</td>
        <td>${range(g.waist[b.back][b.waist], g.waist[b.back][b.waist + 1])}</td>
        <td>${range(g.biceps[b.back][b.biceps], g.biceps[b.back][b.biceps + 1])}</td>
        <td class="r"><span class="bar" style="width:${Math.min(60, n)}px"></span>${n}</td></tr>`;
    }).join('');
  }

  function renderGarment() {
    $$('#efit button', root).forEach(b => b.classList.toggle('on', b.dataset.v === st.fit));
    $('#egarment tbody', root).innerHTML = Sizing.garment(st.you, st.fit, { length: draft?.fit?.length, sleeve: draft?.fit?.sleeve }).map(r => `
      <tr title="${esc(r.formula)}"><td>${r.label} <span class="src ${r.source[0]}">${r.source === 'measured' ? 'Measured' : 'Derived'}</span></td>
        <td class="r">${f(r.body)}</td><td class="r">${r.ease >= 0 ? '+' : ''}${f(r.ease)}</td><td class="r"><b>${f(r.garment)}</b></td></tr>`).join('');
  }

  const YOU_FIELDS = [['back', 'Back width'], ['waist', 'Waist'], ['biceps', 'Biceps']];
  function renderYou() {
    $('#eyou', root).innerHTML = YOU_FIELDS.map(([k, l]) => `
      <div class="range-row"><div class="top"><span>${l}</span><output>${f(st.you[k])} cm</output></div>
        <input type="range" data-you="${k}" min="${RANGES[k][0]}" max="${RANGES[k][1]}" step="0.5" value="${st.you[k]}"></div>`).join('');
  }

  // Fine-tune inputs, grouped per back band.
  const EDGE_LABELS = { back: ['Min', 'S / M', 'M / L', 'L / XL', 'Max'], waist: ['Min', 'Lean / Regular', 'Regular / Full', 'Max'], biceps: ['Min', 'Standard / Strong', 'Max'] };
  function renderFine() {
    const g = st.grid, inp = (k, v, l) => `<label>${l}<input type="number" step="0.5" data-k="${k}" value="${v}"></label>`;
    $('#efgrid', root).innerHTML = `<div><h4>Back width</h4>${g.back.map((v, i) => inp(`back:${i}`, v, EDGE_LABELS.back[i])).join('')}</div>`
      + BACK_NAMES.map((n, b) => `<div><h4>${n} · waist</h4>${g.waist[b].map((v, i) => inp(`waist:${b}:${i}`, v, EDGE_LABELS.waist[i])).join('')}
        <h4>${n} · biceps</h4>${g.biceps[b].map((v, i) => inp(`biceps:${b}:${i}`, v, EDGE_LABELS.biceps[i])).join('')}</div>`).join('');
  }

  // Cheap redraw on every drag frame; tables and inputs once the drag ends.
  let frame = 0;
  function draw(full) {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (st.mode === 'cube') drawCube();
      else { mapSvg.innerHTML = SizeMap.map(st); stripSvg.innerHTML = SizeMap.strips(st); }
      renderSel();
      if (full) { renderTable(); renderFine(); }
    });
  }

  function moveEdge(key, v) {
    const [kind, a, b] = key.split(':');
    const edges = kind === 'back' ? st.grid.back : st.grid[kind][+a];
    Sizing.setEdge(edges, +(kind === 'back' ? a : b), v, RANGES[kind]);
    recompute();
    draw(false);
  }

  const handlers = {
    onEdge: moveEdge,
    onPick: no => { st.sel = no; draw(true); },
    onActive: (key, done) => { st.active = key; if (done) { Sizing.saveGrid(st.grid); draw(true); } else draw(false); },
  };
  SizeMap.bindDrag(mapSvg, 'map', handlers);
  SizeMap.bindDrag(stripSvg, 'strips', handlers);
  SizeCube.bind(cubeSvg, st.view, { onPick: handlers.onPick, onChange: drawCube });

  // 3D view vs. the flat views where band edges can be dragged.
  $('#eview', root).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    st.mode = b.dataset.v;
    $$('#eview button', root).forEach(x => x.classList.toggle('on', x === b));
    $('#ecubebox', root).hidden = st.mode !== 'cube';
    $('#eflat', root).hidden = st.mode !== 'flat';
    draw(false);
  });
  $('#ecam', root).addEventListener('click', e => { const b = e.target.closest('button'); if (b) SizeCube.animateTo(st.view, b.dataset.v, drawCube); });

  $('#etable tbody', root).addEventListener('click', e => { const tr = e.target.closest('tr'); if (tr) handlers.onPick(+tr.dataset.size); });
  $('#efit', root).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.fit = b.dataset.v; renderGarment(); } });
  $('#eyou', root).addEventListener('input', e => {
    const k = e.target.dataset.you; if (!k) return;
    st.you[k] = +e.target.value;
    e.target.previousElementSibling.querySelector('output').textContent = `${f(st.you[k])} cm`;
    st.sel = Sizing.sizeFor(st.you, st.grid).no;
    renderGarment(); draw(true);
  });
  $('#efgrid', root).addEventListener('change', e => {
    const k = e.target.dataset.k; if (!k || !Number.isFinite(+e.target.value)) return;
    moveEdge(k, +e.target.value); Sizing.saveGrid(st.grid); draw(true);
  });
  const resetTo = grid => { st.grid = grid; recompute(); Sizing.saveGrid(st.grid); st.sel = Sizing.sizeFor(st.you, st.grid).no; draw(true); };
  $('#eEven', root).addEventListener('click', () => resetTo(Sizing.evenOut(st.grid)));
  $('#eReset', root).addEventListener('click', () => resetTo(Sizing.clone(Sizing.DEFAULT_GRID)));

  renderYou(); renderGarment(); draw(true);
};
