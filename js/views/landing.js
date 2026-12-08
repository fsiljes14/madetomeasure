/* Landing — campaign hero, manifesto, four-colour collection (model photography),
 * how it works, guarantees and final CTA. */
window.Views = window.Views || {};

Views.landing = root => {
  const { COLORS, BASE_PRICE, eur, studio, $$ } = UI;
  // 'all' shows the editorial campaign shots; 'women' / 'men' the matching studio shots.
  const product = (c, filter) => {
    const src = filter === 'all' ? c.photo : studio(filter, c.key);
    const link = filter === 'all' ? c.key : `${c.key}-${filter}`;
    return `
    <a class="product" href="#/create/${link}">
      <div class="product-photo ${filter === 'all' ? '' : 'studio'}"><img src="${src}" alt="Model wearing the ${c.name} made-to-measure t-shirt" loading="lazy"></div>
      <div class="product-meta">
        <div><h3>${c.name}</h3><p class="muted small">${c.desc}</p></div>
        <div class="product-price"><span class="dot" style="background:${c.hex}"></span>${eur(BASE_PRICE)}</div>
      </div>
      <span class="btn product-cta">Customize</span>
    </a>`;
  };
  const products = filter => COLORS.map(c => product(c, filter)).join('');

  root.innerHTML = `
    <section class="hero2">
      <div class="container center">
        <p class="eyebrow">Made-to-measure t-shirts</p>
        <h1 class="display">Made to measure.<br>Made for you.</h1>
        <p class="lead center-block">Enter your real measurements once. We cut and sew a t-shirt that exists in no other size.</p>
        <div class="hero-cta center-flex">
          <a class="btn btn-solid" href="#/create">Create yours</a>
          <button class="btn btn-ghost" data-scroll="collection">Shop the colours</button>
        </div>
      </div>
      <div class="hero2-media"><img src="assets/models/campaign.jpg" alt="Four models wearing the white, navy, tobacco and sage t-shirts"></div>
    </section>

    <section class="manifesto">
      <div class="container">
        <p class="display">When clothes fit, you wear them.<br><span class="muted">When you wear them, they last.</span></p>
      </div>
    </section>

    <section class="section" id="collection">
      <div class="container">
        <div class="center">
          <h2 class="display section-title">Four colours. One size: yours.</h2>
          <p class="section-sub">Long-staple cotton, a clean crew neck and our woven side label. Everything else is decided by your body.</p>
        </div>
        <div class="collection-filter"><div class="segmented" id="colFilter">
          <button data-v="all" class="on">All</button><button data-v="women">Women</button><button data-v="men">Men</button>
        </div></div>
        <div class="products" id="products">${products('all')}</div>
      </div>
    </section>

    <section class="section how" id="how">
      <div class="container">
        <p class="eyebrow center">How it works</p>
        <h2 class="display section-title center">Three steps. No sizes.</h2>
        <div class="how-grid">
          <div class="how-step"><div class="num">01</div><h3>Measure once</h3>
            <p>Start with height and weight. We estimate your 17 measurements, then you fine-tune each one with a simple guide for every tape position.</p></div>
          <div class="how-step"><div class="num">02</div><h3>Choose your fit</h3>
            <p>Slim, regular or relaxed. Length, sleeve and neckline. See every colour on our models before you order.</p></div>
          <div class="how-step"><div class="num">03</div><h3>Delivered to your door</h3>
            <p>We generate your pattern, then cut and sew it to order. Your fit profile is saved, so reordering takes seconds.</p></div>
        </div>
      </div>
    </section>

    <section class="split">
      <div class="split-media"><img src="assets/box.jpg" alt="Navy t-shirt folded in its box" loading="lazy"></div>
      <div class="split-copy">
        <p class="eyebrow">Made to order</p>
        <h2 class="display section-title">Nothing is made until you order it.</h2>
        <p class="muted">No overproduction, no unsold stock, no landfill. Every piece is cut for one person and arrives in a box made to keep.</p>
      </div>
    </section>

    <section class="band">
      <div class="container">
        <div class="big">17 measurements.</div>
        <p class="display" style="font-size:clamp(28px,4vw,44px);margin:8px 0 0">One t-shirt.</p>
        <div class="ruler"></div>
      </div>
    </section>

    <section class="promises">
      <div class="container promises-grid">
        <div><h4>Free remake</h4><p class="muted small">Not perfect? We remake it free, up to 60 days after delivery.</p></div>
        <div><h4>Free shipping</h4><p class="muted small">Worldwide, shipped from Europe.</p></div>
        <div><h4>Saved fit profile</h4><p class="muted small">Measure once. Reorder in any colour.</p></div>
        <div><h4>Real people</h4><p class="muted small">Fit specialists on chat, 7 days a week.</p></div>
      </div>
    </section>

    <section class="cta-final">
      <h2 class="display section-title">Ready when you are.</h2>
      <a class="btn btn-solid" href="#/create">Start now</a>
    </section>`;

  // Collection filter: All / Women / Men.
  root.querySelector('#colFilter').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('#colFilter button', root).forEach(x => x.classList.toggle('on', x === b));
    root.querySelector('#products').innerHTML = products(b.dataset.v);
  });
};
