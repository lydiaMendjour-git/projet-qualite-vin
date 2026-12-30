{
const C = JSON.parse(document.getElementById('config').textContent);
const $ = id => document.getElementById(id);
const noms = C.ordre;
const garde = {
  lire: c => { try { return localStorage.getItem(c); } catch { return null; } },
  ecrire: (c, v) => { try { localStorage.setItem(c, v); } catch { /* navigation privée */ } },
};
let langue = garde.lire('langue') || (navigator.language.startsWith('fr') ? 'fr' : 'en');
let T = TEXTES[langue] || TEXTES.fr;
const nomDe = m => T.mesures[m] || C.fiches[m][0];
const uniteDe = m => T.unites[C.fiches[m][1]] || C.fiches[m][1];
const fr = (x, d) => x.toLocaleString(langue === 'fr' ? 'fr-FR' : 'en-GB', {useGrouping: false, minimumFractionDigits: d, maximumFractionDigits: d});
const lire = t => Number(String(t).trim().replace(',', '.') || NaN);
const etat = {type: 'rouge', mesures: {}, mystere: null, juste: 0, joues: 0, modele: 0, proba: null};
const champs = {};

// Construction des curseurs, groupe par groupe
for (const groupe of [...new Set(noms.map(m => C.fiches[m][3]))]) {
  const bloc = document.createElement('div');
  bloc.innerHTML = `<h2 data-groupe="${groupe}">${groupe}</h2><div class="grille n${noms.filter(m => C.fiches[m][3] === groupe).length}"></div>`;
  $('groupes').append(bloc);
  for (const m of noms.filter(n => C.fiches[n][3] === groupe)) {
    const dec = C.fiches[m][2], id = m.replaceAll(' ', '-');
    const div = document.createElement('div');
    div.className = 'mesure';
    div.innerHTML = `<div class="tete"><label for="${id}"></label><span class="val"><input id="${id}" type="text" inputmode="decimal"><span class="unite"></span></span></div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="aire"/><line class="barre-seuil" x1="0" x2="100"/><path class="ligne"/></svg>
      <input type="range" min="0" max="1000">`;
    bloc.lastChild.append(div);
    const [texte, curseur] = div.querySelectorAll('input');
    champs[m] = {nom: div.querySelector('label'), unite: div.querySelector('.unite'), texte, curseur, dec, aire: div.querySelector('.aire'), ligne: div.querySelector('.ligne')};
    const s = div.querySelector('.barre-seuil');
    s.setAttribute('y1', 100 - 100 * C.seuil); s.setAttribute('y2', 100 - 100 * C.seuil);
    curseur.addEventListener('input', () => {
      const [a, b] = C.plages[etat.type][m];
      etat.mesures[m] = Number((a + (b - a) * curseur.value / 1000).toFixed(dec));
      texte.value = fr(etat.mesures[m], dec);
      curseur.setAttribute('aria-valuetext', `${texte.value} ${uniteDe(m)}`);
      quitterDefi(); demander();
    });
    texte.addEventListener('change', () => {
      etat.mesures[m] = lire(texte.value);
      placer(m); quitterDefi(); demander();
    });
  }
}

function placer(m) {
  const [a, b] = C.plages[etat.type][m];
  champs[m].curseur.value = 1000 * (etat.mesures[m] - a) / (b - a);
}

function charger(type, mesures) {
  etat.type = type;
  etat.mesures = {...mesures};
  document.body.dataset.type = type;
  $('t-' + type).checked = true;
  $('raisons-texte').textContent = T.raisons(type);
  for (const m of noms) {
    champs[m].texte.value = fr(mesures[m], champs[m].dec);
    placer(m);
  }
  demander();
}

// Appel au modèle : une seule requête à la fois, la dernière demande gagne
let enCours = false, aRefaire = false;
async function demander() {
  if (enCours) { aRefaire = true; return; }
  enCours = true;
  try {
    const r = await fetch('/api/expliquer', {method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({...etat.mesures, type: etat.type, langue})});
    const d = await r.json();
    if (r.ok) afficher(d); else alerter(d.erreurs);
  } catch { alerter([T.panne]); }
  enCours = false;
  if (aRefaire) { aRefaire = false; demander(); }
}

function alerter(messages) {
  $('alerte').hidden = !messages.length;
  $('alerte').textContent = messages.join(' ');
}

// Le verre : le haut du liquide est à y = 326 (vide) jusqu'à 44 (plein)
const niveau = p => 326 - 282 * p;
$('repere').setAttribute('transform', `translate(0 ${niveau(C.seuil)})`);

let affiche = 0, image = 0;
function compter(cible) {
  cancelAnimationFrame(image);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { affiche = cible; $('pourcent').textContent = Math.round(cible); return; }
  const pas = () => {
    affiche += (cible - affiche) * .2;
    if (Math.abs(cible - affiche) < .4) affiche = cible;
    $('pourcent').textContent = Math.round(affiche);
    if (affiche !== cible) image = requestAnimationFrame(pas);
  };
  pas();
}

function afficher(d) {
  etat.proba = d.probabilite;
  etat.dernier = d;
  alerter(d.avertissements.length ? [...d.avertissements, T.moinsFiable] : []);
  $('liquide').style.transform = `translateY(${niveau(d.probabilite) - 10}px)`;
  compter(100 * d.probabilite);
  const marge = Math.abs(d.probabilite - d.seuil);
  $('verdict').textContent = marge < .04 ? (d.bon ? T.bonJuste : T.presque) : (d.bon ? T.bon : T.pasBon);
  $('phrase').textContent = T.phrase(Math.round(100 * d.seuil));
  for (const m of noms) {
    const pts = d.courbes[m].map((p, i, t) => `${(100 * i / (t.length - 1)).toFixed(1)} ${(100 - 100 * p).toFixed(1)}`).join(' L');
    champs[m].ligne.setAttribute('d', 'M' + pts);
    champs[m].aire.setAttribute('d', `M0 100 L${pts} L100 100 Z`);
  }
  const tri = noms.map(m => [m, d.effets[m]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const max = Math.max(.1, Math.abs(tri[0][1]));
  $('effets').innerHTML = tri.map(([m, e]) => {
    const l = 50 * Math.abs(e) / max, pts = Math.round(100 * e);
    return `<li><span>${nomDe(m)}</span><span class="axe"><i class="${e < 0 ? 'moins' : 'plus'}" style="left:${e < 0 ? 50 - l : 50}%;width:${l}%"></i></span><b>${pts > 0 ? '+' : pts < 0 ? '−' : ''}${Math.abs(pts)} ${T.points(pts)}</b></li>`;
  }).join('');
}

// Vin mystère : un vrai vin du jeu de test, dont on devine la note
function ecrireDefi() {
  if (!etat.mystere) return;
  $('defi-texte').textContent = etat.reponse ? T.revele(etat.mystere.note, ...etat.reponse) : T.defi(etat.mystere.type);
  $('score').textContent = etat.joues ? T.score(etat.joues, etat.juste, etat.modele) : '';
}
function quitterDefi() { etat.mystere = null; $('defi').hidden = true; }
$('mystere').addEventListener('click', async () => {
  try {
    const v = await (await fetch('/api/vin-mystere')).json();
    charger(v.type, v.mesures);
    etat.mystere = v; etat.reponse = null;
    $('defi').hidden = false; $('defi-choix').hidden = false;
    ecrireDefi();
  } catch { alerter([T.panne]); }
});
$('defi-choix').addEventListener('click', e => {
  const choix = e.target.dataset.choix;
  if (choix === undefined || !etat.mystere || etat.proba === null) return;
  const bon = etat.mystere.note >= 7, vous = (choix === '1') === bon, lui = (etat.proba >= C.seuil) === bon;
  etat.joues++; etat.juste += vous; etat.modele += lui;
  $('defi-choix').hidden = true;
  etat.reponse = [bon, vous, lui];
  ecrireDefi();
  $('mystere').focus();
});

$('typique').addEventListener('click', () => { quitterDefi(); charger(etat.type, C.typique[etat.type]); });
for (const t of ['rouge', 'blanc']) $('t-' + t).addEventListener('change', () => { quitterDefi(); charger(t, C.typique[t]); });
$('reglages').addEventListener('submit', e => e.preventDefault());

for (const id of ['points-rappel', 'points-precision'])
  $(id).innerHTML = Array.from({length: 100}, (_, i) => `<i class="${i < $(id).dataset.n ? 'on' : ''}"></i>`).join('');

// Langue
function traduire() {
  T = TEXTES[langue] || TEXTES.fr;
  document.documentElement.lang = langue;
  document.title = T.titre;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = T[e.dataset.t];
  for (const e of document.querySelectorAll('[data-groupe]')) e.textContent = T.groupes[e.dataset.groupe] || e.dataset.groupe;
  for (const e of document.querySelectorAll('[data-modele]')) e.textContent = T.modeles[e.dataset.modele] || e.dataset.modele;
  for (const e of document.querySelectorAll('[data-auc]')) e.textContent = fr(Number(e.dataset.auc), 3);
  for (const m of noms) {
    champs[m].nom.textContent = nomDe(m);
    champs[m].unite.textContent = uniteDe(m);
    champs[m].curseur.setAttribute('aria-label', `${nomDe(m)}, ${T.curseur}`);
    if (Number.isFinite(etat.mesures[m])) champs[m].texte.value = fr(etat.mesures[m], champs[m].dec);
  }
  $('rappel-b').textContent = T.rappelB($('points-rappel').dataset.n);
  $('precision-b').textContent = T.precisionB($('points-precision').dataset.n);
  $('raisons-texte').textContent = T.raisons(etat.type);
  $('langue').textContent = T.autreLangue; $('langue').lang = T.autreLangueCode;
  nommerMode(); ecrireDefi();
  if (etat.dernier) demander();
}
$('langue').addEventListener('click', () => { langue = T.autreLangueCode; garde.ecrire('langue', langue); traduire(); });

// Mode sombre ou clair
const racine = document.documentElement;
function nommerMode() { $('mode').textContent = racine.dataset.mode === 'sombre' ? T.clair : T.sombre; }
$('mode').addEventListener('click', () => {
  racine.dataset.mode = racine.dataset.mode === 'sombre' ? 'clair' : 'sombre';
  garde.ecrire('mode', racine.dataset.mode); nommerMode();
});
traduire();

// Vin de départ : un rouge un peu plus riche que la moyenne
charger('rouge', {...C.typique.rouge, alcohol: 12, 'volatile acidity': .36, sulphates: .76, density: .9955});
}
