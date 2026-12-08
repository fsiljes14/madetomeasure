/* Store — client-side persistence (localStorage) for accounts, fit profiles, cart and orders.
 * Prototype only: replace with a real backend + auth before going live. */
const Store = (() => {
  const KEY = 'mtm.v2';
  const empty = () => ({ users: {}, session: null, cart: [], draft: null, orders: [] });
  let state = load();

  function load() {
    try { return Object.assign(empty(), JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch (e) { return empty(); }
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
    window.dispatchEvent(new CustomEvent('store:change'));
  }
  const uid = () => Math.random().toString(36).slice(2, 10);

  // Non-cryptographic hash — fine for a demo, NOT for production passwords.
  function hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(16);
  }

  return {
    uid,

    /* ---- Auth ---- */
    user() { return state.session ? state.users[state.session] || null : null; },
    register({ name, email, password }) {
      email = email.trim().toLowerCase();
      if (state.users[email]) throw new Error('An account with this email already exists.');
      state.users[email] = { name: name.trim(), email, pass: hash(password), profiles: [], orders: [], createdAt: Date.now() };
      state.session = email;
      persist();
      return state.users[email];
    },
    login(email, password) {
      const u = state.users[email.trim().toLowerCase()];
      if (!u || u.pass !== hash(password)) throw new Error('Incorrect email or password.');
      state.session = u.email;
      persist();
      return u;
    },
    logout() { state.session = null; persist(); },

    /* ---- Saved fit profiles (body measurements) ---- */
    saveProfile(profile) {
      const u = this.user();
      if (!u) return null;
      const copy = JSON.parse(JSON.stringify(profile));
      copy.id = copy.id || uid();
      copy.updatedAt = Date.now();
      const i = u.profiles.findIndex(p => p.id === copy.id);
      if (i >= 0) u.profiles[i] = copy; else u.profiles.push(copy);
      persist();
      return copy;
    },
    deleteProfile(id) {
      const u = this.user();
      if (!u) return;
      u.profiles = u.profiles.filter(p => p.id !== id);
      persist();
    },

    /* ---- Configurator draft ---- */
    draft() { return state.draft; },
    setDraft(d) { state.draft = d; persist(); },
    clearDraft() { state.draft = null; persist(); },

    /* ---- Cart ---- */
    cart() { return state.cart; },
    cartCount() { return state.cart.reduce((n, i) => n + i.qty, 0); },
    cartTotal() { return state.cart.reduce((n, i) => n + i.price * i.qty, 0); },
    addToCart(item) { state.cart.push({ ...JSON.parse(JSON.stringify(item)), id: uid(), qty: 1 }); persist(); },
    setQty(id, qty) {
      const it = state.cart.find(i => i.id === id);
      if (it) it.qty = Math.max(1, Math.min(10, qty));
      persist();
    },
    removeFromCart(id) { state.cart = state.cart.filter(i => i.id !== id); persist(); },
    clearCart() { state.cart = []; persist(); },

    /* ---- Orders ---- */
    placeOrder(order) {
      order.id = 'MTM-' + Date.now().toString(36).toUpperCase().slice(-6);
      order.createdAt = Date.now();
      state.orders.push(order);
      const u = this.user();
      if (u) u.orders.push(order.id);
      persist();
      return order;
    },
    order(id) { return state.orders.find(o => o.id === id) || null; },
    userOrders() {
      const u = this.user();
      return u ? state.orders.filter(o => u.orders.includes(o.id)).reverse() : [];
    },
  };
})();
