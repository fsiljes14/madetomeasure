/* Landing — the newspaper front page set inside the mill (js/views/world.js): a 3D
 * walk through the archive photographs fills the window behind the page, and the page
 * scrolls over it. Each block names its scene with data-scene; chapter cuttings open
 * each scene, and the content (spec strip, collection, how it works, teasers, box,
 * promises) rides on paper sheets over it. */
window.Views = window.Views || {};

Views.landing = root => {
  const { COLORS, BASE_PRICE, eur, studio, tee, $$ } = UI;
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
    ${World.layers()}

    <section class="w-hero" data-scene="hall">
      <h1 class="w-title">You are<br>not a size.</h1>
      <p class="w-standfirst">Made-to-measure t-shirts, cut to your three measures and sewn one by one.</p>
      <p class="w-cue">Scroll to walk through the mill <span aria-hidden="true">↓</span></p>
    </section>
    ${World.chapter('hall')}

    ${World.chapter('light')}
    <section class="w-band" data-scene="light">
      <div class="container sheet" data-reveal>
        <div class="front-strip">
          <div class="strip-brand">The<br>Made to<br>Measure</div>
          <dl class="strip-specs">
            <div><dt>3 Fits</dt><dd>Slim / Regular / Relaxed</dd></div>
            <div><dt>3 Measures</dt><dd>Back width / Waist / Biceps</dd></div>
            <div><dt>4 Colours</dt><dd>White / Navy / Tobacco / Sage</dd></div>
            <div><dt>Label</dt><dd>Woven, sewn on the side seam</dd></div>
          </dl>
          <div class="strip-tees">${COLORS.map(c => `
            <a href="#/create/${c.key}">${tee(c.hex)}<span>${c.name} <b>${eur(BASE_PRICE)}</b></span></a>`).join('')}</div>
          <a class="btn btn-red strip-cta" href="#/create">Find <br>your fit <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>

    ${World.chapter('hands')}
    <section class="w-band" id="collection" data-scene="hands">
      <div class="container sheet" data-reveal>
        <div class="np-head center">
          <p class="np-kicker">Section A · The Collection</p>
          <h2 class="np-title sm">Four colours. One size: yours.</h2>
          <p class="np-dek">Long-staple cotton, a clean crew neck and our woven side label. Everything else is decided by your body.</p>
        </div>
        <div class="collection-filter"><div class="segmented" id="colFilter">
          <button data-v="all" class="on">All</button><button data-v="women">Women</button><button data-v="men">Men</button>
        </div></div>
        <div class="products" id="products">${products('all')}</div>
      </div>
    </section>

    ${World.chapter('ledger')}
    <section class="w-band how" id="how" data-scene="ledger">
      <div class="container sheet" data-reveal>
        <h2 class="np-h2 center">Three steps. No sizes.</h2>
        <div class="np-cols three">
          <article><span class="np-num">01</span><h3>Measure once</h3>
            <p>Three measures: back width, waist and biceps. We pre-fill them from your height and weight; you check them with a tape and a simple guide.</p></article>
          <article><span class="np-num">02</span><h3>Choose your fit</h3>
            <p>Slim, regular or relaxed. Length and sleeve. See every colour on our models before you order.</p></article>
          <article><span class="np-num">03</span><h3>Cut and sewn for you</h3>
            <p>Our size engine places you in one of 24 blocks, then adds your ease. We cut and sew to order and save your fit for next time.</p></article>
        </div>
      </div>
    </section>

    ${World.chapter('yarn')}
    <section class="w-band teasers" data-scene="yarn">
      <div class="container teaser-grid" data-reveal>
        <a class="teaser" href="#/size-engine">
          <p class="np-kicker">Section B</p>
          <h3 class="np-title sm">The Size Engine</h3>
          <p>Twenty-four sizes, three measures, five hundred customers. See exactly how your t-shirt is calculated, and drag the boundaries yourself.</p>
          <span class="read-more">Read the workings →</span>
        </a>
        <a class="teaser dark" href="#/manifesto">
          <p class="np-kicker">Section C</p>
          <h3 class="np-title sm">The Manifesto</h3>
          <p>Clothes should fit people, not the other way round. Why we still build this business the old way: by hand, with care, for one person at a time.</p>
          <span class="read-more">Read the manifesto →</span>
        </a>
      </div>
    </section>
    <section class="w-band" data-scene="yarn">
      <div class="container sheet split-sheet" data-reveal>
        <div class="split">
          <figure class="split-media np-photo"><img src="assets/vintage/box.jpg" alt="Navy t-shirt folded in its box, in an old photograph" loading="lazy">
            <figcaption>Fig. 3 — Folded in tissue, boxed to keep.</figcaption></figure>
          <div class="split-copy">
            <p class="np-kicker">Made to order</p>
            <h2 class="np-title sm">Nothing is made until you order it.</h2>
            <p>No overproduction, no unsold stock, no landfill. Every piece is cut for one person and arrives in a box made to keep.</p>
          </div>
        </div>
        <div class="promises">
          <div class="promises-grid">
            <div><h4>Free remake</h4><p class="small">Not perfect? We remake it free, up to 60 days after delivery.</p></div>
            <div><h4>Free shipping</h4><p class="small">Worldwide, shipped from Europe.</p></div>
            <div><h4>Saved fit profile</h4><p class="small">Measure once. Reorder in any colour.</p></div>
            <div><h4>Real people</h4><p class="small">Fit specialists on chat, 7 days a week.</p></div>
          </div>
        </div>
      </div>
    </section>
    <section class="w-close" data-scene="yarn">
      <article class="w-cutting" data-reveal>
        <p class="w-kicker"><span>No. VI</span> · Dispatch</p>
        <h2 class="w-headline">Ready when you are.</h2>
        <p class="w-dek">Folded in tissue, boxed to keep, shipped from Europe. Made for one person: you.</p>
        <a class="btn btn-red" href="#/create">Find your fit <span aria-hidden="true">→</span></a>
      </article>
    </section>`;

  // Collection filter: All / Women / Men.
  root.querySelector('#colFilter').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('#colFilter button', root).forEach(x => x.classList.toggle('on', x === b));
    root.querySelector('#products').innerHTML = products(b.dataset.v);
  });

  return World.mount(root); // teardown: stops the walk (and the 3D scene) when leaving
};
