/* Checkout + payment gateway (simulated) + order confirmation. */
window.Views = window.Views || {};

/* Payments — swap `charge` for Stripe (Payment Element / Checkout Session)
 * when a backend exists. Test cards: 4242… succeeds, 4000 0000 0000 0002 is declined. */
const Payments = {
  luhn(num) {
    let sum = 0, alt = false;
    for (let i = num.length - 1; i >= 0; i--) {
      let n = +num[i];
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n; alt = !alt;
    }
    return num.length >= 13 && sum % 10 === 0;
  },
  brand(num) {
    if (/^4/.test(num)) return 'Visa';
    if (/^(5[1-5]|2[2-7])/.test(num)) return 'Mastercard';
    if (/^3[47]/.test(num)) return 'Amex';
    return '';
  },
  charge({ method, card }) {
    return new Promise((resolve, reject) => setTimeout(() => {
      if (method === 'card' && card.number === '4000000000000002') reject(new Error('Your bank declined the payment. Please try another card.'));
      else resolve({ id: 'pay_' + Store.uid(), method, last4: card?.number.slice(-4) });
    }, 1600));
  },
};

Views.checkout = root => {
  const { $, $$, esc, eur, color, icons } = UI;
  const items = Store.cart();
  if (!items.length) { location.hash = '#/bag'; return; }
  const user = Store.user(), total = Store.cartTotal();
  let method = 'card';

  root.innerHTML = `
    <section class="container page">
      <h1 class="display page-title">Checkout</h1>
      <div class="cart-layout">
        <form id="payForm" novalidate>
          <h3 class="co-h">1 · Contact & delivery</h3>
          <div class="grid-2">
            <div class="input-row"><label>Full name</label><input class="input" name="name" autocomplete="name" value="${esc(user?.name || '')}" required></div>
            <div class="input-row"><label>Email</label><input class="input" name="email" type="email" autocomplete="email" value="${esc(user?.email || '')}" required></div>
          </div>
          <div class="input-row"><label>Address</label><input class="input" name="address" autocomplete="street-address" required></div>
          <div class="grid-2">
            <div class="input-row"><label>Postcode</label><input class="input" name="zip" inputmode="numeric" autocomplete="postal-code" required></div>
            <div class="input-row"><label>City</label><input class="input" name="city" autocomplete="address-level2" required></div>
          </div>

          <h3 class="co-h">2 · Payment</h3>
          <div class="pay-methods">
            <button type="button" class="pay-m on" data-m="card">Card</button>
            <button type="button" class="pay-m" data-m="apple">Apple Pay</button>
            <button type="button" class="pay-m" data-m="paypal">PayPal</button>
          </div>
          <div id="cardFields">
            <div class="input-row"><label>Card number <span id="brand" class="muted"></span></label>
              <input class="input" name="cc" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" maxlength="23"></div>
            <div class="grid-2">
              <div class="input-row"><label>Expiry</label><input class="input" name="exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" maxlength="5"></div>
              <div class="input-row"><label>CVC</label><input class="input" name="cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"></div>
            </div>
          </div>
          <p class="form-error" id="payErr"></p>
          <button class="btn btn-solid btn-block pay-btn" type="submit">${icons.lock}<span>Pay ${eur(total)}</span></button>
          <p class="muted small center" style="margin-top:12px">Encrypted payment · Demo mode: use 4242 4242 4242 4242</p>
        </form>

        <aside class="totals">
          ${items.map(i => `<div class="row"><span><span class="dot sm" style="background:${color(i.color).hex}"></span>${color(i.color).name} × ${i.qty}</span><span>${eur(i.price * i.qty)}</span></div>`).join('')}
          <div class="row"><span>Shipping</span><span>Free</span></div>
          <div class="row total"><span>Total</span><span>${eur(total)}</span></div>
        </aside>
      </div>
    </section>`;

  const form = $('#payForm', root), err = $('#payErr', root);
  const cc = form.cc, exp = form.exp;

  // Live formatting for card number and expiry.
  cc.addEventListener('input', () => {
    const digits = cc.value.replace(/\D/g, '').slice(0, 19);
    cc.value = digits.replace(/(.{4})/g, '$1 ').trim();
    $('#brand', root).textContent = Payments.brand(digits);
  });
  exp.addEventListener('input', () => {
    const v = exp.value.replace(/\D/g, '').slice(0, 4);
    exp.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v;
  });

  $$('.pay-m', root).forEach(b => b.addEventListener('click', () => {
    method = b.dataset.m;
    $$('.pay-m', root).forEach(x => x.classList.toggle('on', x === b));
    $('#cardFields', root).style.display = method === 'card' ? '' : 'none';
  }));

  function validate() {
    $$('.input', form).forEach(i => i.classList.remove('invalid'));
    const bad = el => { el.classList.add('invalid'); return false; };
    let ok = true;
    ['name', 'address', 'zip', 'city'].forEach(n => { if (!form[n].value.trim()) ok = bad(form[n]); });
    if (!/^\S+@\S+\.\S+$/.test(form.email.value)) ok = bad(form.email);
    if (method === 'card') {
      if (!Payments.luhn(cc.value.replace(/\s/g, ''))) ok = bad(cc);
      const [mm, yy] = exp.value.split('/').map(Number);
      const expDate = new Date(2000 + yy, mm);
      if (!(mm >= 1 && mm <= 12) || expDate < new Date()) ok = bad(exp);
      if (!/^\d{3,4}$/.test(form.cvc.value)) ok = bad(form.cvc);
    }
    return ok;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    err.textContent = '';
    if (!validate()) { err.textContent = 'Please check the highlighted fields.'; return; }
    const btn = $('.pay-btn', form);
    btn.disabled = true;
    btn.querySelector('span').textContent = 'Processing…';
    try {
      const payment = await Payments.charge({ method, card: { number: cc.value.replace(/\s/g, '') } });
      const order = Store.placeOrder({
        items: JSON.parse(JSON.stringify(items)), total, payment,
        shipping: { name: form.name.value, email: form.email.value, address: form.address.value, zip: form.zip.value, city: form.city.value },
      });
      Store.clearCart();
      Store.clearDraft();
      location.hash = '#/order/' + order.id;
    } catch (ex) {
      err.textContent = ex.message;
      btn.disabled = false;
      btn.querySelector('span').textContent = `Pay ${eur(total)}`;
    }
  });
};

Views.confirmation = (root, id) => {
  const { esc, eur, icons } = UI;
  const o = Store.order(id);
  if (!o) { location.hash = '#/'; return; }
  const eta = new Date(o.createdAt + 14 * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  const stages = ['Order received', 'Pattern generated', 'Cut & sewn', 'Shipped'];
  root.innerHTML = `
    <section class="container page confirm">
      <div class="confirm-check">${icons.check}</div>
      <p class="eyebrow center">Order ${o.id}</p>
      <h1 class="display page-title center">Thank you, ${esc(o.shipping.name.split(' ')[0])}.</h1>
      <p class="muted center">We’re starting on your t-shirt. It will arrive in ${esc(o.shipping.city)} by ${eta}.</p>
      <ol class="timeline">${stages.map((s, i) => `<li class="${i === 0 ? 'on' : ''}"><span></span>${s}</li>`).join('')}</ol>
      <img class="confirm-img" src="assets/box.jpg" alt="Your t-shirt in its box">
      <p class="center"><strong>${eur(o.total)}</strong> <span class="muted">· paid with ${o.payment.method === 'card' ? 'card ···· ' + o.payment.last4 : o.payment.method === 'apple' ? 'Apple Pay' : 'PayPal'}</span></p>
      <div class="center" style="margin-top:28px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
        <a class="btn" href="#/account">View my account</a><a class="btn btn-solid" href="#/">Back to home</a>
      </div>
    </section>`;
};
