/* Account portal — sign in / register, saved fit profiles, order history. */
window.Views = window.Views || {};

Views.account = root => {
  const { $, $$, esc, eur, color } = UI;
  const user = Store.user();
  if (!user) return renderAuth(root);

  const avatars = user.profiles.length ? user.profiles.map(p => `
    <article class="acc-card">
      <div class="acc-avatar">${p.name ? esc(p.name[0]).toUpperCase() : '·'}</div>
      <div class="acc-meta">
        <strong>${esc(p.name || 'Unnamed')}</strong>
        <span class="muted small">${p.height} cm · ${p.weight} kg · back ${p.m.shoulderToShoulder} · waist ${p.m.waist} · biceps ${p.m.biceps}</span>
      </div>
      <div class="acc-actions">
        <a class="btn" href="#/create/avatar-${p.id}">Use</a>
        <button class="btn btn-ghost" data-del="${p.id}">Delete</button>
      </div>
    </article>`).join('')
    : `<p class="muted">No fit profiles yet. <a class="link" href="#/create">Create your first</a>.</p>`;

  const orders = Store.userOrders();
  const orderRows = orders.length ? orders.map(o => `
    <a class="acc-card" href="#/order/${o.id}">
      <div class="acc-meta"><strong>${o.id}</strong>
        <span class="muted small">${new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · ${o.items.length} item${o.items.length > 1 ? 's' : ''}</span></div>
      <div class="dots">${o.items.map(i => `<span class="dot" style="background:${color(i.color).hex}"></span>`).join('')}</div>
      <strong>${eur(o.total)}</strong>
    </a>`).join('') : '<p class="muted">You haven’t placed any orders yet.</p>';

  root.innerHTML = `
    <section class="container page">
      <p class="eyebrow">My account</p>
      <h1 class="display page-title">Hello, ${esc(user.name.split(' ')[0])}.</h1>
      <div class="acc-section"><div class="acc-head"><h2>My fit profiles</h2><a class="link" href="#/create">New profile</a></div>${avatars}</div>
      <div class="acc-section"><div class="acc-head"><h2>Orders</h2></div>${orderRows}</div>
      <div class="acc-section"><div class="acc-head"><h2>Details</h2></div>
        <p class="muted" style="margin:0 0 16px">${esc(user.name)} · ${esc(user.email)}</p>
        <button class="btn" id="logout">Sign out</button></div>
    </section>`;

  $$('[data-del]', root).forEach(b => b.addEventListener('click', () => {
    if (!confirm('Delete this fit profile?')) return;
    Store.deleteProfile(b.dataset.del);
    Views.account(root);
  }));
  $('#logout', root).addEventListener('click', () => { Store.logout(); UI.toast('Signed out'); Views.account(root); });
};

function renderAuth(root, mode = 'login') {
  const { $, $$ } = UI;
  const isLogin = mode === 'login';
  root.innerHTML = `
    <section class="auth">
      <div class="auth-card">
        <p class="eyebrow center">My account</p>
        <h1 class="display center">${isLogin ? 'Welcome back.' : 'Create your account.'}</h1>
        <p class="muted center" style="margin:10px 0 28px">Save your fit profile and reorder without measuring again.</p>
        <div class="segmented auth-tabs">
          <button data-mode="login" class="${isLogin ? 'on' : ''}">Sign in</button>
          <button data-mode="register" class="${!isLogin ? 'on' : ''}">Register</button>
        </div>
        <form id="authForm" novalidate>
          ${isLogin ? '' : `<div class="input-row"><label for="aname">Name</label><input class="input" id="aname" autocomplete="name" required></div>`}
          <div class="input-row"><label for="aemail">Email</label><input class="input" id="aemail" type="email" autocomplete="email" required></div>
          <div class="input-row"><label for="apass">Password</label><input class="input" id="apass" type="password" autocomplete="${isLogin ? 'current' : 'new'}-password" minlength="6" required></div>
          <p class="form-error" id="aerr"></p>
          <button class="btn btn-solid btn-block" type="submit">${isLogin ? 'Sign in' : 'Create account'}</button>
        </form>
      </div>
    </section>`;

  $$('[data-mode]', root).forEach(b => b.addEventListener('click', () => renderAuth(root, b.dataset.mode)));
  $('#authForm', root).addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#aemail', root).value, pass = $('#apass', root).value;
    const err = $('#aerr', root);
    try {
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Please enter a valid email.');
      if (pass.length < 6) throw new Error('Password must be at least 6 characters.');
      if (isLogin) Store.login(email, pass);
      else {
        const name = $('#aname', root).value.trim();
        if (!name) throw new Error('Please tell us your name.');
        Store.register({ name, email, password: pass });
      }
      UI.toast(isLogin ? 'Signed in' : 'Account created');
      // Return to the configurator if the customer came from there mid-flow.
      const draft = Store.draft();
      if (draft && draft.step >= 2) location.hash = '#/create';
      else Views.account(root);
    } catch (ex) { err.textContent = ex.message; }
  });
}
