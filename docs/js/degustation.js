{
  const GROUPES = [['Corps', 'Body', ['alcohol', 'density', 'residual sugar']], ['Acidité', 'Acidity', ['pH', 'fixed acidity', 'volatile acidity', 'citric acid']],
    ['Sels et conservation', 'Salts and preservation', ['chlorides', 'sulphates', 'free sulfur dioxide', 'total sulfur dioxide']]];
  const noms = GROUPES.flatMap(g => g[2]), champs = {};
  const etat = {type: 'rouge', mesures: {}, servi: false, r: null, conseil: null};
  const verre = creerVerre($('#verre'), {repere: MOTEUR.seuil}), grand = creerVerre($('#grand-verre'), {repere: MOTEUR.seuil});
  const lire = t => Number(String(t).trim().replace(/\s/g, '').replace(',', '.') || NaN);

  for (const [fr, en, mesures] of GROUPES) {
    const bloc = document.createElement('div');
    bloc.innerHTML = `<h2 data-en="${en}">${fr}</h2><div class="grille"></div>`;
    $('#groupes').append(bloc);
    for (const m of mesures) {
      const id = m.replaceAll(' ', '-'), [nom, nomEn, unite, dec] = FICHES[m], div = document.createElement('div');
      div.className = 'mesure';
      div.innerHTML = `<div class="tete"><label for="${id}" data-en="${nomEn}">${nom}</label><span class="val"><input id="${id}" type="text" inputmode="decimal">${unite}</span></div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="aire"/><path class="ligne"/></svg><input type="range" min="0" max="1000">`;
      bloc.lastChild.append(div);
      const [texte, curseur] = $$('input', div);
      champs[m] = {texte, curseur, dec, aire: $('.aire', div), ligne: $('.ligne', div)};
      curseur.addEventListener('input', () => {
        const [a, b] = DONNEES.plages[etat.type][m];
        etat.mesures[m] = Number((a + (b - a) * curseur.value / 1000).toFixed(dec));
        ecrire(m); actualiser();
      });
      texte.addEventListener('change', () => { etat.mesures[m] = lire(texte.value); placer(m); actualiser(); });
    }
  }
  function ecrire(m) {
    const c = champs[m];
    if (Number.isFinite(etat.mesures[m])) c.texte.value = etat.mesures[m].toLocaleString(L('fr-FR', 'en-GB'), {useGrouping: false, minimumFractionDigits: c.dec, maximumFractionDigits: c.dec});
    c.curseur.setAttribute('aria-label', nomDe(m) + L(', curseur', ', slider'));
    c.curseur.setAttribute('aria-valuetext', avecUnite(m, etat.mesures[m]));
  }
  function placer(m) { const [a, b] = DONNEES.plages[etat.type][m]; champs[m].curseur.value = 1000 * (etat.mesures[m] - a) / (b - a); }

  /** Change de vin et remet le verre à vide. */
  function preparer(type, mesures) {
    Object.assign(etat, {type, mesures: {...mesures}, servi: false});
    document.body.dataset.type = type; $('#t-' + type).checked = true;
    document.body.classList.remove('servi');
    noms.forEach(m => { ecrire(m); placer(m); });
    actualiser();
  }

  let image = 0;
  const actualiser = () => { cancelAnimationFrame(image); image = requestAnimationFrame(dessiner); };
  function erreurs() {
    const faux = noms.filter(m => !Number.isFinite(etat.mesures[m]) || etat.mesures[m] < 0);
    const loin = noms.filter(m => !faux.includes(m) && (etat.mesures[m] < DONNEES.bornes[m][0] || etat.mesures[m] > DONNEES.bornes[m][1]));
    const messages = [...faux.map(m => `${nomDe(m)}${L(' : entrez un nombre positif.', ': enter a positive number.')}`),
      ...loin.map(m => L(`${nomDe(m)} : valeur jamais vue par le modèle (${nombre(DONNEES.bornes[m][0], champs[m].dec)} à ${nombre(DONNEES.bornes[m][1], champs[m].dec)}). La note est moins fiable.`,
        `${nomDe(m)}: the model has never seen this value (${nombre(DONNEES.bornes[m][0], champs[m].dec)} to ${nombre(DONNEES.bornes[m][1], champs[m].dec)}). The score is less reliable.`))];
    $('#alerte').hidden = !messages.length; $('#alerte').textContent = messages.join(' ');
    return faux.length > 0;
  }
  function verdict(p) {
    if (p >= .6) return L('Une très belle bouteille', 'A very fine bottle');
    if (p >= .4) return L('Un bon vin', 'A good wine');
    if (p >= MOTEUR.seuil) return L('Bon vin, de justesse', 'Good, but only just');
    if (p >= .15) return L('Presque un bon vin', 'Almost a good wine');
    return L('Un vin de tous les jours', 'An everyday wine');
  }
  const liste = l => new Intl.ListFormat(L('fr', 'en')).format(l.map(enPhrase));
  const ecrit = {majuscule: s => s[0].toUpperCase() + s.slice(1)};

  /** Commentaire écrit à partir des vrais effets calculés par le modèle. */
  function mot({p, effets}) {
    const tri = Object.entries(effets).sort((a, b) => b[1] - a[1]);
    const plus = tri.filter(e => e[1] > .02).slice(0, 2).map(e => e[0]), moins = tri.filter(e => e[1] < -.02).slice(-2).reverse().map(e => e[0]);
    const debut = p >= .6 ? L('Celui-ci mérite un beau verre.', 'This one deserves a proper glass.') : p >= .4 ? L('De quoi faire plaisir à table.', 'A pleasure at the table.')
      : p >= MOTEUR.seuil ? L('Il passe la barre, sans marge.', 'It clears the bar, with nothing to spare.') : p >= .15 ? L("Il lui manque peu de chose.", 'It is only missing a little.') : L('Honnête, mais les experts en attendraient plus.', 'Honest, but experts would want more.');
    const suite = [];
    if (plus.length) suite.push(L(`Ses atouts : ${liste(plus)}.`, `Its strengths: ${liste(plus)}.`));
    if (moins.length) suite.push(L(`Ce qui le retient : ${liste(moins)}.`, `What holds it back: ${liste(moins)}.`));
    if (!suite.length) suite.push(L("Ses mesures sont celles d'un vin typique : rien ne dépasse, ni en bien ni en mal.", 'Its measurements are those of a typical wine: nothing stands out, for better or worse.'));
    return [debut, ...suite].join(' ').replace(/ ([:?!])/g, '\u00a0$1');
  }
  /** Le meilleur changement d'une seule mesure (hors densité, qui dépend de l'alcool et du sucre). */
  function trouverConseil({p, courbes}) {
    let c = null;
    for (const m of noms.filter(m => m !== 'density')) courbes[m].forEach((q, i) => {
      if (!c || q > c.q) { const [a, b] = DONNEES.plages[etat.type][m]; c = {m, q, x: Number((a + (b - a) * i / (courbes[m].length - 1)).toFixed(champs[m].dec))}; }
    });
    return c && c.q - p > .03 ? c : null;
  }

  function dessiner() {
    if (erreurs()) return;
    const r = etat.r = MOTEUR.expliquer(etat.mesures, etat.type);
    $('#verser').hidden = etat.servi; $('#commentaire').hidden = !etat.servi;
    $('#rang').hidden = !etat.servi;
    if (!etat.servi) {
      verre.niveau(0); $('#pourcent').textContent = '?'; $('#pourcent').dataset.valeur = 0;
      $('#verdict').textContent = L('Votre vin est prêt', 'Your wine is ready');
      $('#phrase').textContent = L('Ajustez ses mesures, puis versez-le pour découvrir sa note.', 'Adjust its measurements, then pour it to discover its score.');
      return;
    }
    verre.niveau(r.p); compter($('#pourcent'), Math.round(100 * r.p), 500);
    $('#verdict').textContent = verdict(r.p);
    $('#phrase').textContent = L(`C'est la probabilité d'obtenir au moins 7 sur 10. Le modèle dit « bon » à partir de ${Math.round(100 * MOTEUR.seuil)} %.`, `The probability of scoring at least 7 out of 10. The model says “good” from ${Math.round(100 * MOTEUR.seuil)}% up.`);
    for (const m of noms) {
      const pts = r.courbes[m].map((p, i, t) => `${(100 * i / (t.length - 1)).toFixed(1)} ${(100 - 100 * p).toFixed(1)}`).join(' L');
      champs[m].ligne.setAttribute('d', 'M' + pts); champs[m].aire.setAttribute('d', `M0 100 L${pts} L100 100 Z`);
    }
    $('#rang').innerHTML = situer(r.p);
    $('#mot').textContent = mot(r);
    $('#avis-mesures').innerHTML = noms.map(m => [m, r.effets[m]]).filter(e => Math.abs(e[1]) >= .02).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([m, e]) => {
      const t = DONNEES.typique[etat.type][m], plus = etat.mesures[m] > t, n = Math.round(100 * Math.abs(e));
      return `<li class="carte"><b>${e > 0 ? '+' : '−'}${n} ${n > 1 ? 'points' : 'point'}</b><p>${nomDe(m)} : ${avecUnite(m, etat.mesures[m]).replace(/\.$/, '')}. ${L(`Un vin typique en a ${plus ? 'moins' : 'plus'} (${avecUnite(m, t)}). Cela fait ${e > 0 ? 'monter' : 'baisser'} la note.`, `A typical wine has ${plus ? 'less' : 'more'} (${avecUnite(m, t)}). This pushes the score ${e > 0 ? 'up' : 'down'}.`)}</p></li>`;
    }).join('');
    const c = etat.conseil = trouverConseil(r);
    $('#essayer').hidden = !c;
    $('#conseil').textContent = c ? L(`Pour gagner des points : ${enPhrase(c.m)} à ${avecUnite(c.m, c.x)}. Le modèle passerait à ${Math.round(100 * c.q)} %.`, `To gain points: ${enPhrase(c.m)} at ${avecUnite(c.m, c.x)}. The model would go up to ${Math.round(100 * c.q)}%.`)
      : L('Aucun réglage seul ne ferait vraiment mieux.', 'No single setting would do much better.');
    const tri = noms.map(m => [m, r.effets[m]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), max = Math.max(.1, Math.abs(tri[0][1]));
    $('#effets').innerHTML = tri.map(([m, e]) => {
      const l = 50 * Math.abs(e) / max, n = Math.round(100 * e);
      return `<li><span>${nomDe(m)}</span><span class="axe milieu"><i class="${e < 0 ? 'moins' : ''}" style="left:${e < 0 ? 50 - l : 50}%;width:${l}%"></i></span><b>${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)} ${Math.abs(n) > 1 ? 'points' : 'point'}</b></li>`;
    }).join('');
    const t = L(etat.type, etat.type === 'rouge' ? 'red' : 'white');
    $('#note-effets').textContent = L(`Chaque barre compare la mesure à celle d'un vin ${t} typique, les autres restant fixes. Alcool, sucre et densité vont ensemble dans un vrai vin : lisez leurs effets ensemble.`, `Each bar compares the measurement with a typical ${t} wine, all else unchanged. Alcohol, sugar and density go together in a real wine, so read their effects together.`);
  }

  /** La fiche du vin montrée à la révélation. */
  function fiche(r) {
    $('#s-verdict').textContent = verdict(r.p); $('#s-mot').textContent = mot(r);
    $('#s-bouteille').innerHTML = bouteille(etat.type === 'rouge' ? L('Rouge', 'Red') : L('Blanc', 'White'), avecUnite('alcohol', etat.mesures.alcohol));
    $('#s-etoiles').innerHTML = situer(r.p);
  }
  const situer = p => `${etoiles(etoilesDe(p))}<span>${L(`Mieux classé que ${Math.round(100 * rang(p))} % des vins testés`, `Ranked above ${Math.round(100 * rang(p))}% of the tested wines`)}</span>`;
  const scene = $('#scene-surprise');
  async function reveler() {
    cancelAnimationFrame(image); if (erreurs()) return;
    const r = MOTEUR.expliquer(etat.mesures, etat.type);
    scene.classList.add('attente'); $('#s-pourcent').textContent = '0'; $('#s-pourcent').dataset.valeur = 0;
    fiche(r);
    scene.showModal();
    await grand.verser(r.p);
    scene.classList.remove('attente');
    compter($('#s-pourcent'), Math.round(100 * r.p), 1300);
    if (r.p >= MOTEUR.seuil) eclabousser($('#grand-verre'));
    etat.servi = true; document.body.classList.add('servi'); dessiner();
    $('#s-suite').focus({preventScroll: true});
  }
  $('#verser').addEventListener('click', reveler);
  $('#s-suite').addEventListener('click', () => { scene.close(); $('#commentaire').scrollIntoView(); });
  $('#s-autre').addEventListener('click', () => { scene.close(); auHasard(); });
  function auHasard() {
    const v = DONNEES.vinsTest[Math.floor(Math.random() * DONNEES.vinsTest.length)];
    preparer(v[0], Object.fromEntries(DONNEES.mesures.map((m, i) => [m, v[i + 2]]))); scrollTo({top: 0});
  }
  $('#hasard').addEventListener('click', auHasard);
  $('#typique').addEventListener('click', () => preparer(etat.type, DONNEES.typique[etat.type]));
  for (const t of ['rouge', 'blanc']) $('#t-' + t).addEventListener('change', () => preparer(t, DONNEES.typique[t]));
  $('#essayer').addEventListener('click', () => { const {m, x} = etat.conseil; etat.mesures[m] = x; ecrire(m); placer(m); dessiner(); });
  $('#reglages').addEventListener('submit', e => e.preventDefault());
  auChangement.push(() => { noms.forEach(ecrire); dessiner(); if (etat.r) fiche(etat.r); });
  // Vin de départ : un rouge un peu plus riche que la moyenne
  preparer('rouge', {...DONNEES.typique.rouge, 'alcohol': 12, 'volatile acidity': .36, 'sulphates': .76, 'density': .9955});
  traduire();
}
