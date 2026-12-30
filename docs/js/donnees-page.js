{
  const notes = Object.entries(DONNEES.notes), max = Math.max(...notes.map(n => n[1]));
  let mesure = 'alcohol';
  $('#choix-mesure').innerHTML = Object.keys(DONNEES.correlations).sort((a, b) => Math.abs(DONNEES.correlations[b]) - Math.abs(DONNEES.correlations[a]))
    .map(m => `<button type="button" data-m="${m}" aria-pressed="${m === mesure}" data-en="${FICHES[m][1]}">${FICHES[m][0]}</button>`).join('');
  $('#choix-mesure').addEventListener('click', e => {
    if (!e.target.dataset.m) return;
    mesure = e.target.dataset.m;
    $$('#choix-mesure button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mesure));
    tracer();
  });
  const svg = $('#densite');
  svg.innerHTML = '<path class="autre"/><path class="bon"/><line/><g></g>';
  function tracer() {
    const h = DONNEES.histogrammes[mesure], W = svg.clientWidth, H = svg.clientHeight - 28, n = h.bon.length, haut = Math.max(...h.bon, ...h.autre) * 1.05;
    const X = i => W * i / (n - 1), Y = v => H - H * v / haut;
    // Courbe lissée passant par le milieu de chaque segment ; toujours le même nombre de points, donc animable
    const chemin = v => `M0 ${H} L0 ${Y(v[0])} ` + v.slice(1).map((y, i) => `Q${X(i)} ${Y(v[i])} ${(X(i) + X(i + 1)) / 2} ${(Y(v[i]) + Y(y)) / 2}`).join(' ') + ` L${W} ${Y(v[n - 1])} L${W} ${H} Z`;
    $('.bon', svg).setAttribute('d', chemin(h.bon)); $('.autre', svg).setAttribute('d', chemin(h.autre));
    $('line', svg).setAttribute('x2', W); $('line', svg).setAttribute('y1', H); $('line', svg).setAttribute('y2', H);
    $('g', svg).innerHTML = (W < 600 ? [0, .5, 1] : [0, .25, .5, .75, 1]).map(k => `<text x="${W * k}" y="${H + 22}" text-anchor="${k === 0 ? 'start' : k === 1 ? 'end' : 'middle'}">${avecUnite(mesure, h.bas + (h.haut - h.bas) * k)}</text>`).join('');
    const c = DONNEES.correlations[mesure], fort = Math.abs(c) >= .25, moyen = Math.abs(c) >= .1;
    $('#lecture').textContent = fort || moyen
      ? L(`Chez les bons vins, cette mesure est en général plus ${c > 0 ? 'haute' : 'basse'}. C'est un ${fort ? 'indice utile' : 'petit indice'} (corrélation de ${nombre(c, 2)}).`, `In good wines, this measurement is usually ${c > 0 ? 'higher' : 'lower'}. It is a ${fort ? 'useful' : 'small'} clue (correlation of ${nombre(c, 2)}).`)
      : L(`Les deux formes se recouvrent presque : prise seule, cette mesure n'aide guère (corrélation de ${nombre(c, 2)}).`, `The two shapes almost overlap: on its own, this measurement hardly helps (correlation of ${nombre(c, 2)}).`);
  }
  function ecrire() {
    $('#notes').innerHTML = notes.map(([n, v]) => `<div class="${n >= 7 ? 'bon' : ''}"><b>${nombre(v)}</b><i style="--h:${(90 * v / max).toFixed(1)}%"></i></div>`).join('');
    $('#notes-pieds').innerHTML = notes.map(([n]) => `<span>${n}/10</span>`).join('');
    $('#correlations').innerHTML = Object.entries(DONNEES.correlations).sort((a, b) => b[1] - a[1]).map(([m, c]) =>
      `<li><span>${nomDe(m)}</span><span class="axe milieu"><i class="${c < 0 ? 'moins' : ''}" style="left:${c < 0 ? 50 + 100 * c : 50}%;width:${100 * Math.abs(c)}%"></i></span><b>${nombre(c, 2).replace('-', '−')}</b></li>`).join('');
    svg.setAttribute('aria-label', L('Distribution de la mesure choisie, pour les bons vins et les autres', 'Distribution of the chosen measurement, for good wines and the others'));
    tracer();
  }
  addEventListener('resize', tracer);
  auChangement.push(ecrire);
  traduire(); surveiller();
}
