/* Configurator — split view: 360° photo turntable of a model wearing the exact
 * configuration (left) with a Women / Men filter, and the step panel (right). */
window.Views = window.Views || {};

const Cfg = {
  newDraft() {
    const profile = { id: null, name: 'Me', build: 'male', height: 178, weight: 75, edited: false };
    profile.m = Measurements.estimate(profile.height, profile.weight, profile.build);
    return { step: 0, color: 'navy', model: 'men', profile, fit: { ease: 'regular', length: 'regular', sleeve: 'short', neck: 'crew' } };
  },
};

Views.configurator = (root, param) => {
  const { $, $$, eur, color } = UI;
  const steps = CfgSteps.list;
  const d = Store.draft() || Cfg.newDraft();
  d.model = d.model || (d.profile.build === 'female' ? 'women' : 'men');
  d.fit.neck = 'crew'; // crew neck only

  // Deep links: #/create/<colour>, #/create/<colour>-<women|men>, #/create/avatar-<profileId>
  const [pColor, pModel] = (param || '').split('-');
  if (color(pColor)) d.color = pColor;
  if (pModel === 'women' || pModel === 'men') d.model = pModel;
  if (param && param.startsWith('avatar-')) {
    const pr = Store.user()?.profiles.find(p => p.id === param.slice(7));
    if (pr) { d.profile = JSON.parse(JSON.stringify(pr)); d.step = 2; }
  }

  root.innerHTML = `
    <section class="cfg">
      <div class="cfg-stage">
        <div class="stage-photo turntable" id="stagePhoto"></div>
        <div class="segmented stage-filter" id="modelFilter">
          <button data-v="women">Women</button><button data-v="men">Men</button>
        </div>
        <div class="stage-hud">
          <div><div class="stage-title" id="stageTitle"></div><div class="stage-hint" id="stageHint"></div></div>
        </div>
      </div>
      <div class="cfg-panel">
        <nav class="steps" id="stepsNav"></nav>
        <div class="step-body" id="stepBody"></div>
        <div class="cfg-foot">
          <div class="price" id="price"></div>
          <button class="btn btn-ghost" id="back">Back</button>
          <button class="btn btn-solid" id="next">Continue</button>
        </div>
      </div>
    </section>`;

  const viewer = Viewer.mount($('#stagePhoto'));
  function showPhoto() {
    viewer.set({ gender: d.model, fit: d.fit, colour: d.color });
    $$('#modelFilter button').forEach(b => b.classList.toggle('on', b.dataset.v === d.model));
  }

  const requiredValid = () => Measurements.required().every(f => Measurements.isValid(f.key, d.profile.m[f.key]));

  // Refresh photo, price and captions; persist draft. Batched to one frame.
  let pending = false;
  function change() {
    Store.setDraft(d);
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      showPhoto();
      $('#price').textContent = eur(UI.priceOf(d.fit));
      $('#stageTitle').textContent = `${color(d.color).name}${d.profile.name ? ' · ' + d.profile.name : ''}`;
      const block = Sizing.sizeFor(Sizing.fromProfile(d.profile.m), Sizing.loadGrid());
      $('#stageHint').textContent = d.step >= 2 ? `Size engine block ${block.code} · ${Sizing.FITS[d.fit.ease]?.name || 'Regular'} fit` : 'Drag to turn · woven side label included';
      updateNext();
    });
  }

  function updateNext() {
    const last = d.step === steps.length - 1;
    const next = $('#next');
    next.textContent = last ? 'Add to bag' : 'Continue';
    next.disabled = d.step >= 2 && !requiredValid();
    $('#back').style.visibility = d.step === 0 ? 'hidden' : 'visible';
  }

  function render() {
    $('#stepsNav').innerHTML = steps.map((s, i) =>
      `<button data-i="${i}" class="${i === d.step ? 'on' : i < d.step ? 'done' : ''}">${s.label}</button>`).join('');
    const body = $('#stepBody');
    body.innerHTML = steps[d.step].render(d);
    steps[d.step].bind(body, d, ctx);
    change();
  }

  const ctx = {
    change, rerender: render,
    // Choosing a body type also shows the matching model.
    setModel: m => { d.model = m; change(); },
  };

  function go(i) {
    if (i > 2 && !requiredValid()) { UI.toast('Check the measurements marked in red'); i = 2; }
    d.step = Math.max(0, Math.min(steps.length - 1, i));
    render();
    if (window.innerWidth < 960) $('.cfg-panel').scrollIntoView({ behavior: 'smooth' });
  }

  function addToCart() {
    let profile = d.profile;
    if (Store.user() && d.saveProfile !== false) {
      profile = Store.saveProfile(d.profile);
      d.profile.id = profile.id;
    }
    Store.addToCart({ color: d.color, model: d.model, profile, fit: d.fit, price: UI.priceOf(d.fit) });
    Store.setDraft({ ...d, step: 3 });
    UI.toast('Added to your bag');
    location.hash = '#/bag';
  }

  $('#stepsNav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
  $('#back').addEventListener('click', () => go(d.step - 1));
  $('#next').addEventListener('click', () => (d.step === steps.length - 1 ? addToCart() : go(d.step + 1)));
  $('#modelFilter').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ctx.setModel(b.dataset.v); });

  render();
};
