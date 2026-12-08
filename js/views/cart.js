/* Cart — line items with their fit profile, quantity, totals. */
window.Views = window.Views || {};

Views.cart = root => {
  const { $$, esc, eur, color } = UI;
  const L = CfgSteps.LABELS;
  const items = Store.cart();

  if (!items.length) {
    root.innerHTML = `
      <section class="container page empty">
        <h1 class="display page-title">Your bag is empty.</h1>
        <p class="muted">Start with your measurements and design a t-shirt made only for you.</p>
        <a class="btn btn-solid" href="#/create">Create yours</a>
      </section>`;
    return;
  }

  const lines = items.map(i => {
    const c = color(i.color), f = i.fit;
    return `
      <article class="line">
        <div class="line-img"><img src="${Viewer.src(i.model || 'men', f, i.color)}" alt="" onerror="this.onerror=null;this.src='${UI.studio(i.model || 'men', i.color)}'"></div>
        <div class="line-info">
          <h3>Made-to-measure t-shirt · ${c.name}</h3>
          <p class="muted small">Fit profile: ${esc(i.profile.name || 'Unnamed')} · ${i.profile.height} cm</p>
          <p class="muted small">${L.ease[f.ease]} fit · ${L.length[f.length]} length · ${L.sleeve[f.sleeve]} sleeve · Crew neck · Woven side label</p>
          <div class="line-actions">
            <div class="qty"><button data-q="-1" data-id="${i.id}" aria-label="Less">−</button><span>${i.qty}</span><button data-q="1" data-id="${i.id}" aria-label="More">+</button></div>
            <button class="link small" data-rm="${i.id}">Remove</button>
          </div>
        </div>
        <strong class="line-price">${eur(i.price * i.qty)}</strong>
      </article>`;
  }).join('');

  const total = Store.cartTotal();
  root.innerHTML = `
    <section class="container page">
      <h1 class="display page-title">Your bag</h1>
      <div class="cart-layout">
        <div>${lines}</div>
        <aside class="totals">
          <div class="row"><span>Subtotal</span><span>${eur(total)}</span></div>
          <div class="row"><span>Shipping</span><span>Free</span></div>
          <div class="row total"><span>Total</span><span>${eur(total)}</span></div>
          <p class="muted small">VAT included. Made to order in 10–14 days.</p>
          <a class="btn btn-solid btn-block" href="#/checkout">Checkout</a>
          <a class="btn btn-ghost btn-block" href="#/create">Add another t-shirt</a>
        </aside>
      </div>
    </section>`;

  $$('[data-q]', root).forEach(b => b.addEventListener('click', () => {
    const it = Store.cart().find(i => i.id === b.dataset.id);
    Store.setQty(it.id, it.qty + +b.dataset.q);
    Views.cart(root);
  }));
  $$('[data-rm]', root).forEach(b => b.addEventListener('click', () => { Store.removeFromCart(b.dataset.rm); Views.cart(root); }));
};
