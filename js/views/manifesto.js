/* Manifesto — why we make clothes this way, set as a newspaper front page. */
window.Views = window.Views || {};

Views.manifesto = root => {
  root.innerHTML = `
    <section class="paper-page manifesto-page">
      <div class="container">
        <header class="np-head center">
          <p class="np-kicker">Section C · The Manifesto</p>
          <h1 class="np-title">Clothes should fit people.<br>Not the other way round.</h1>
          <p class="np-dek">Why we still cut one t-shirt at a time, in an age that would rather print a million of the same.</p>
        </header>

        <div class="np-rule double"></div>

        <div class="np-spread">
          <figure class="np-photo"><img src="assets/vintage/weaver.jpg" alt="An old weaver at a wooden loom" loading="lazy">
            <figcaption>Fig. 1 — The weaver. Every thread passed through a pair of hands.</figcaption></figure>
          <figure class="np-photo tilt"><img src="assets/vintage/ledger.jpg" alt="A desk with quill, ink and handwritten measurement tables" loading="lazy">
            <figcaption>Fig. 2 — The ledger. Measures first, cloth second.</figcaption></figure>
        </div>

        <div class="np-cols manifesto-cols">
          <article>
            <h3>The shop decided</h3>
            <p class="dropcap">For a century the shop has decided what shape you are. Small, medium, large: three or four guesses, made in a meeting, sold to millions. If the shoulders fit, the waist pulls. If the waist fits, the sleeves hang. And so we learned to blame our bodies for a problem that was never ours.</p>
            <p>We think that is the wrong way round. A garment is made for a person. It should start with that person, not with a rack.</p>
          </article>
          <article>
            <h3>The old way, on purpose</h3>
            <p>We build this business the way good businesses were always built: with care, with quality and with people who know their craft. Long-staple cotton. A clean crew neck. Seams sewn by hand-guided machines, not by a line that never stops.</p>
            <p>We do not automate what should be done well. We measure, we calculate, and then a person cuts your cloth. Technology helps us be precise; it does not replace the hands.</p>
          </article>
          <article>
            <h3>Value, not volume</h3>
            <p>Nothing is made until you order it. No overproduction, no unsold stock, no landfill. We would rather sell you one t-shirt you wear for years than five you forget in a drawer.</p>
            <p>That is what we mean by giving value back to the product: something made for one body, finished with our woven label, built to last.</p>
          </article>
        </div>

        <blockquote class="np-pull">“You are not a size.<br>You are a person with measurements.”</blockquote>

        <div class="np-cols three principles">
          <article><span class="np-num">I.</span><h3>People first</h3><p>The garment adapts to you. You never adapt to the garment.</p></article>
          <article><span class="np-num">II.</span><h3>Craft over speed</h3><p>Fewer pieces, made properly, by people who care how they are made.</p></article>
          <article><span class="np-num">III.</span><h3>Made to last</h3><p>Good cloth, honest seams and a free remake if it is not right.</p></article>
        </div>

        <div class="np-sign">
          <span class="stamp">Made to<br>Measure<small>Est. 2026</small></span>
          <p>Signed, the people who cut your cloth.</p>
          <a class="btn btn-red" href="#/create">Find your fit <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>`;
};
