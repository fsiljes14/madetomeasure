/* App — hash router, header state and global UI wiring. */
(() => {
  const { $ } = UI;
  const routes = {
    '': Views.landing,
    create: Views.configurator,
    account: Views.account,
    bag: Views.cart,
    checkout: Views.checkout,
    order: Views.confirmation,
    'size-engine': Views.sizeEngine,
    manifesto: Views.manifesto,
  };
  let cleanup = null;

  function route() {
    const [path = '', param] = location.hash.replace(/^#\/?/, '').split('/');
    const view = routes[path] || Views.landing;
    if (typeof cleanup === 'function') cleanup(); // views may return a teardown function
    const root = $('#view');
    root.innerHTML = '';
    window.scrollTo(0, 0);
    cleanup = view(root, param && decodeURIComponent(param));
    document.body.dataset.route = path || 'home';
    document.querySelectorAll('.nav-main a').forEach(a => a.classList.toggle('on', a.dataset.route === (path || 'home')));
    pendingScroll && scrollToSection(pendingScroll);
    pendingScroll = null;
  }

  function updateHeader() {
    const n = Store.cartCount(), badge = $('#bagCount');
    badge.hidden = !n;
    badge.textContent = n;
    $('#accountLink').classList.toggle('signed-in', !!Store.user());
  }

  // In-page section links (they must not fight the hash router).
  let pendingScroll = null;
  function scrollToSection(id) {
    requestAnimationFrame(() => { const el = document.getElementById(id); el && Scroll.scrollTo(el); });
  }
  document.addEventListener('click', e => {
    const link = e.target.closest('[data-scroll]');
    if (!link) return;
    e.preventDefault();
    const id = link.dataset.scroll;
    if (document.getElementById(id)) scrollToSection(id);
    else { pendingScroll = id; location.hash = '#/'; }
  });

  $('#brandLogo').innerHTML = UI.logo();
  $('#footerLogo').innerHTML = UI.logo();
  // Newspaper dateline: today's date in the masthead.
  $('#dateline').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase() + ' · No. 001 · PRICE ' + UI.eur(UI.BASE_PRICE);
  $('#accountLink').innerHTML = UI.icons.user;
  $('#bagLink').insertAdjacentHTML('afterbegin', UI.icons.bag);

  window.addEventListener('hashchange', route);
  window.addEventListener('store:change', updateHeader);
  updateHeader();
  route();
})();
