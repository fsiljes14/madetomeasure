/* Configurator steps — each step renders its HTML and binds its events.
 * ctx: { change(), rerender(), setModel(m) } provided by configurator.js */
const CfgSteps = (() => {
  const { COLORS, esc, $$, eur } = UI;

  const seg = (name, value, options) => `
    <div class="segmented" data-seg="${name}">
      ${options.map(([v, label]) => `<button type="button" data-v="${v}" class="${v === value ? 'on' : ''}">${label}</button>`).join('')}
    </div>`;
  const bindSeg = (el, onPick) => $$('[data-seg]', el).forEach(s => s.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('button', s).forEach(x => x.classList.toggle('on', x === b));
    onPick(s.dataset.seg, b.dataset.v);
  }));

  const color = {
    label: 'Colour',
    render: d => `
      <h2>Choose your colour</h2>
      <p class="muted">Four shades designed to work together. You can change it at any time.</p>
      <div class="swatches">
        ${COLORS.map(c => `
          <button class="swatch ${c.key === d.color ? 'on' : ''}" data-color="${c.key}">
            <span class="dot" style="background:${c.hex}"></span>
            <div><strong>${c.name}</strong><span>${c.desc}</span></div>
          </button>`).join('')}
      </div>`,
    bind: (el, d, ctx) => $$('[data-color]', el).forEach(b => b.addEventListener('click', () => {
      d.color = b.dataset.color;
      $$('.swatch', el).forEach(x => x.classList.toggle('on', x === b));
      ctx.change();
    })),
  };

  const basics = {
    label: 'You',
    render: d => {
      const p = d.profile, user = Store.user();
      const saved = user && user.profiles.length ? `
        <p class="small muted" style="margin:0 0 10px">Use a saved fit profile</p>
        <div class="profile-chips">${user.profiles.map(pr =>
          `<button class="chip-btn ${pr.id === p.id ? 'on' : ''}" data-profile="${pr.id}">${esc(pr.name)}</button>`).join('')}</div>` : '';
      return `
        <h2>Let’s start with you</h2>
        <p class="muted">From your height and weight we pre-fill the three measures our size engine uses. You’ll check them with a tape next.</p>
        ${saved}
        <div class="input-row"><label for="pname">Profile name</label>
          <input class="input" id="pname" maxlength="24" value="${esc(p.name)}" placeholder="e.g. Me"></div>
        <div class="opt-block"><h4>Body type</h4>${seg('build', p.build, [['male', 'Male'], ['female', 'Female']])}</div>
        <div class="range-row"><div class="top"><span>Height</span><output id="oh">${p.height} cm</output></div>
          <input type="range" id="rh" min="140" max="210" step="1" value="${p.height}"></div>
        <div class="range-row"><div class="top"><span>Weight</span><output id="ow">${p.weight} kg</output></div>
          <input type="range" id="rw" min="40" max="150" step="1" value="${p.weight}"></div>
        ${p.edited ? `<p class="small muted">You’ve edited measurements by hand, so we won’t overwrite them. <button class="link" id="reest">Re-estimate from height and weight</button></p>` : ''}`;
    },
    bind: (el, d, ctx) => {
      const p = d.profile;
      const reestimate = () => { if (!p.edited) p.m = Measurements.estimate(p.height, p.weight, p.build); ctx.change(); };
      el.querySelector('#pname').addEventListener('input', e => { p.name = e.target.value; ctx.change(); });
      el.querySelector('#rh').addEventListener('input', e => { p.height = +e.target.value; el.querySelector('#oh').textContent = p.height + ' cm'; reestimate(); });
      el.querySelector('#rw').addEventListener('input', e => { p.weight = +e.target.value; el.querySelector('#ow').textContent = p.weight + ' kg'; reestimate(); });
      bindSeg(el, (_, v) => { p.build = v; ctx.setModel(v === 'female' ? 'women' : 'men'); reestimate(); });
      el.querySelector('#reest')?.addEventListener('click', () => { p.edited = false; reestimate(); ctx.rerender(); });
      $$('[data-profile]', el).forEach(b => b.addEventListener('click', () => {
        const pr = Store.user().profiles.find(x => x.id === b.dataset.profile);
        d.profile = JSON.parse(JSON.stringify(pr));
        ctx.change(); ctx.rerender();
      }));
    },
  };

  const measures = {
    label: 'Measure',
    render: d => {
      const m = d.profile.m;
      const valid = Measurements.required().filter(f => Measurements.isValid(f.key, m[f.key])).length;
      // Only the three measures the size engine uses; each shows its tape guide.
      const fields = `
        <div class="group open">
          ${Measurements.FIELDS.map(f => `
            <div class="field" data-field="${f.key}">
              <label for="m-${f.key}">${f.label} <button type="button" class="help-btn" aria-label="How to measure">?</button></label>
              <div class="num"><input id="m-${f.key}" type="number" inputmode="decimal" step="0.5" value="${m[f.key] ?? ''}"
                class="${m[f.key] !== undefined && !Measurements.isValid(f.key, m[f.key]) ? 'warn' : ''}"><span>${f.unit || 'cm'}</span></div>
              <p class="help">${f.help}</p>
            </div>`).join('')}
        </div>`;
      return `
        <h2>Three measures</h2>
        <p class="muted">That is all we cut from. Use a soft tape, snug but not tight; tap <span class="help-inline">?</span> for how. <span id="mcount">${valid}/3</span> ready.</p>
        ${fields}
        <p class="small muted">Your block: <strong id="mblock"></strong> · <a class="link" href="#/size-engine">How we calculate it</a></p>`;
    },
    bind: (el, d, ctx) => {
      const showBlock = () => { el.querySelector('#mblock').textContent = Sizing.sizeFor(Sizing.fromProfile(d.profile.m), Sizing.loadGrid()).label; };
      showBlock();
      $$('.field', el).forEach(row => {
        const key = row.dataset.field, input = row.querySelector('input');
        row.querySelector('.help-btn').addEventListener('click', () => row.classList.toggle('show-help'));
        input.addEventListener('focus', () => row.classList.add('show-help'));
        input.addEventListener('blur', () => row.classList.remove('show-help'));
        input.addEventListener('input', () => {
          const v = parseFloat(input.value.replace(',', '.'));
          const ok = Measurements.isValid(key, v);
          input.classList.toggle('warn', !ok && input.value !== '');
          if (ok) { d.profile.m[key] = v; d.profile.edited = true; ctx.change(); }
          const n = Measurements.required().filter(f => Measurements.isValid(f.key, d.profile.m[f.key])).length;
          el.querySelector('#mcount').textContent = `${n}/3`;
          showBlock();
        });
      });
    },
  };

  const fit = {
    label: 'Fit',
    render: d => {
      const f = d.fit;
      return `
        <h2>Your fit</h2>
        <p class="muted">Ease is added to your measurements — not to a size. Slim +4, Regular +10, Relaxed +16 cm at the chest.</p>
        <div class="opt-block"><h4>Ease</h4>${seg('ease', f.ease, [['slim', 'Slim'], ['regular', 'Regular'], ['relaxed', 'Relaxed']])}</div>
        <div class="opt-block"><h4>Length</h4>${seg('length', f.length, [['short', 'Hip'], ['regular', 'Classic'], ['long', 'Long']])}</div>
        <div class="opt-block"><h4>Sleeve</h4>${seg('sleeve', f.sleeve, [['short', 'Short'], ['elbow', 'Elbow'], ['long', 'Long · +€10']])}</div>
        <div class="label-note">
          <div class="label-tag">${UI.logo()}</div>
          <div><strong>Woven side label</strong><p class="muted small">Our mark, sewn into the left side seam at the hem. Always included.</p></div>
        </div>`;
    },
    bind: (el, d, ctx) => {
      bindSeg(el, (k, v) => { d.fit[k] = v; ctx.change(); });
    },
  };

  const LABELS = {
    ease: { slim: 'Slim', regular: 'Regular', relaxed: 'Relaxed' },
    length: { short: 'Hip', regular: 'Classic', long: 'Long' },
    sleeve: { short: 'Short', elbow: 'Elbow', long: 'Long' },
    neck: { crew: 'Crew neck' },
  };

  const summary = {
    label: 'Review',
    render: d => {
      const c = UI.color(d.color), f = d.fit, p = d.profile, user = Store.user();
      const rows = [
        ['Colour', c.name], ['Fit profile', `${esc(p.name || 'Unnamed')} · ${p.height} cm`],
        ['Ease', LABELS.ease[f.ease]], ['Length', LABELS.length[f.length]], ['Sleeve', LABELS.sleeve[f.sleeve]],
        ['Neckline', 'Crew neck'], ['Label', 'Woven side label · included'], ['Measurements', `3 of 3 · block ${Sizing.sizeFor(Sizing.fromProfile(p.m), Sizing.loadGrid()).code}`],
      ];
      return `
        <h2>Here’s yours</h2>
        <p class="muted">Check the details. Made to order in 10–14 days.</p>
        <ul class="summary-list">${rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('')}
          <li><span>Total</span><strong>${eur(UI.priceOf(f))}</strong></li></ul>
        ${user
          ? `<label class="check"><input type="checkbox" id="saveProfile" ${d.saveProfile !== false ? 'checked' : ''}> Save this fit profile to my account</label>`
          : `<p class="small muted"><a class="link" href="#/account">Sign in or create an account</a> to save your fit profile and reorder without measuring again.</p>`}`;
    },
    bind: (el, d, ctx) => {
      el.querySelector('#saveProfile')?.addEventListener('change', e => { d.saveProfile = e.target.checked; ctx.change(); });
    },
  };

  return { list: [color, basics, measures, fit, summary], LABELS };
})();
