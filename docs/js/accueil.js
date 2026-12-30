{
  const verre = creerVerre($('#verre')), etapes = $$('.etape');
  // Le verre suit la lecture : son niveau glisse d'une étape à l'autre pendant le défilement.
  let attente = false;
  const suivre = () => {
    attente = false;
    const milieu = innerHeight * .55, c = etapes.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
    let n = 0;
    if (c[0] > milieu) n = etapes[0].dataset.niveau * Math.max(0, 1 - (c[0] - milieu) / innerHeight);
    else for (let i = 0; i < c.length; i++) {
      const a = Number(etapes[i].dataset.niveau);
      if (i === c.length - 1 || c[i + 1] > milieu) { n = i === c.length - 1 ? a : a + (etapes[i + 1].dataset.niveau - a) * (milieu - c[i]) / (c[i + 1] - c[i]); break; }
    }
    verre.niveau(n);
  };
  addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(suivre); } }, {passive: true});
  addEventListener('resize', suivre);
  suivre();
  const compteurs = new IntersectionObserver(l => l.forEach(x => {
    if (!x.isIntersecting) return;
    compteurs.unobserve(x.target);
    const span = document.createElement('span');
    x.target.replaceChildren(span, x.target.dataset.suffixe || '');
    compter(span, Number(x.target.dataset.compte), 1400);
  }), {threshold: .6});
  $$('[data-compte]').forEach(e => compteurs.observe(e));
  auChangement.push(() => $$('[data-compte]').forEach(e => { const s = $('span', e); if (s) s.textContent = nombre(e.dataset.compte); }));
  surveiller(); traduire();
}
