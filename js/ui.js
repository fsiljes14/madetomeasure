/* UI helpers — palette, formatting, icons and the illustrated t-shirt. */
const UI = (() => {
  const COLORS = [
    { key: 'white', name: 'White', desc: 'Optic, clean', hex: '#F4F2EC', photo: 'assets/models/white-woman.jpg' },
    { key: 'navy', name: 'Navy', desc: 'Deep, timeless', hex: '#1E2638', photo: 'assets/models/navy-man.jpg' },
    { key: 'tobacco', name: 'Tobacco', desc: 'Warm brown', hex: '#946A48', photo: 'assets/models/tobacco-man.jpg' },
    { key: 'sage', name: 'Sage', desc: 'Grey-green', hex: '#8E978A', photo: 'assets/models/sage-woman.jpg' },
  ];
  const BASE_PRICE = 49;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const color = key => COLORS.find(c => c.key === key) || null;
  const eur = n => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* The mark: a tape measure (nine ticks, long–short–mid–short–long) whose last tick
   * runs into a thread that loops once and passes through the eye of a needle. */
  function logo() {
    const ticks = [28, 12, 11, 11, 19, 11, 11, 12, 28];
    const lines = ticks.map((h, i) => {
      const x = 2 + i * 9;
      return `<line x1="${x}" y1="30" x2="${x}" y2="${30 - h}" />`;
    }).join('');
    const thread = '<path class="logo-thread" d="M74 30 C76 36 88 37 92 28 C95 21 89 17 86 22 C83 27 92 30 100 23" stroke-width="1.2"/>';
    const needle = '<path d="M97 26 L124 6" stroke-width="1.6"/><ellipse cx="99.5" cy="24.2" rx="2.6" ry=".9" transform="rotate(-36 99.5 24.2)" stroke-width="1"/>';
    return `<svg viewBox="0 0 128 38" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">${lines}${thread}${needle}</svg>`;
  }

  // Flat-lay t-shirt illustration with the woven side label (brand mark) at the hem.
  function tee(hex) {
    const id = 'g' + Math.random().toString(36).slice(2, 7);
    // Narrow side label with the mark turned 90°: strokes run horizontally from a common edge.
    const mark = [7, 3, 3, 3, 5, 3, 3, 3, 7].map((w, i) => `<line x1="140.2" y1="${158.5 + i * 1.6}" x2="${140.2 + w * 0.62}" y2="${158.5 + i * 1.6}"/>`).join('');
    return `<svg class="tee" viewBox="0 0 200 200" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
      <path d="M72 20 C80 31 120 31 128 20 L168 36 L192 76 L160 92 L152 78 L152 184 L48 184 L48 78 L40 92 L8 76 L32 36 Z" fill="${hex}" stroke="rgba(0,0,0,.08)"/>
      <path d="M72 20 C80 31 120 31 128 20 L168 36 L192 76 L160 92 L152 78 L152 184 L48 184 L48 78 L40 92 L8 76 L32 36 Z" fill="url(#${id})"/>
      <path d="M72 20 C82 40 118 40 128 20" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2"/>
      <path d="M76 22 C86 36 114 36 124 22" fill="none" stroke="rgba(0,0,0,.08)" stroke-width="1"/>
      <rect x="139" y="155" width="7" height="20" rx="1" fill="#EFE8DA" stroke="rgba(0,0,0,.12)" stroke-width=".6"/>
      <g stroke="#2a2a2a" stroke-width=".45" stroke-linecap="round">${mark}</g>
    </svg>`;
  }

  const icons = {
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 8h14l-1 13H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  };

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  // Price rule: base + long sleeve. The woven side label is always included.
  function priceOf(fit) {
    return BASE_PRICE + (fit.sleeve === 'long' ? 10 : 0);
  }

  // Studio shot of a model wearing the given colour ('men' | 'women').
  const studio = (gender, key) => `assets/studio/${gender}-${key}.jpg`;

  return { COLORS, BASE_PRICE, $, $$, color, eur, esc, logo, tee, icons, toast, priceOf, studio };
})();
