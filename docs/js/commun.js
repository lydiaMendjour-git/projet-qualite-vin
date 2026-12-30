// Partagé par toutes les pages : en-tête, pied de page, langue, mode, verre animé, apparitions au défilement.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const garde = {
  lire: c => { try { return localStorage.getItem(c); } catch { return null; } },
  ecrire: (c, v) => { try { localStorage.setItem(c, v); } catch { /* navigation privée */ } },
};
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = ms => new Promise(r => setTimeout(r, calme ? 0 : ms));
let langue = garde.lire('langue') || (navigator.language.startsWith('fr') ? 'fr' : 'en');
const L = (fr, en) => (langue === 'fr' ? fr : en);
const nombre = (x, d = 0) => Number(x).toLocaleString(langue === 'fr' ? 'fr-FR' : 'en-GB', {minimumFractionDigits: d, maximumFractionDigits: d});

const FICHES = {
  'alcohol': ['Alcool', 'Alcohol', '% vol.', 1], 'density': ['Densité', 'Density', 'g/cm³', 4], 'residual sugar': ['Sucre résiduel', 'Residual sugar', 'g/L', 1],
  'fixed acidity': ['Acidité fixe', 'Fixed acidity', 'g/L', 1], 'volatile acidity': ['Acidité volatile', 'Volatile acidity', 'g/L', 2],
  'citric acid': ['Acide citrique', 'Citric acid', 'g/L', 2], 'pH': ['pH', 'pH', '', 2],
  'chlorides': ['Chlorures', 'Chlorides', 'g/L', 3], 'sulphates': ['Sulfates', 'Sulphates', 'g/L', 2],
  'free sulfur dioxide': ['SO₂ libre', 'Free SO₂', 'mg/L', 0], 'total sulfur dioxide': ['SO₂ total', 'Total SO₂', 'mg/L', 0],
  'est_blanc': ['Couleur du vin', 'Wine colour', '', 0],
};
const nomDe = m => L(FICHES[m][0], FICHES[m][1]);
const enPhrase = m => (m === 'pH' || m.includes('sulfur') ? nomDe(m) : nomDe(m).toLowerCase());
const avecUnite = (m, x) => `${nombre(x, FICHES[m][3])} ${FICHES[m][2]}`.trim();

const PAGES = [['degustation.html', 'Dégustation', 'Tasting'], ['mystere.html', 'Vins mystères', 'Mystery wines'],
  ['donnees.html', 'Les données', 'The data'], ['modele.html', 'Le modèle', 'The model'], ['projet.html', 'Le projet', 'The project']];
const ici = location.pathname.split('/').pop() || 'index.html';

$('#entete').innerHTML = `<a class="nom" href="index.html" data-en="The glass and the score">Le verre et la note</a>
  <button type="button" id="menu" aria-expanded="false" aria-controls="liens" data-en="Menu">Menu</button>
  <nav id="liens">${PAGES.map(([u, fr, en]) => `<a href="${u}" ${u === ici ? 'aria-current="page"' : ''} data-en="${en}">${fr}</a>`).join('')}
  <span class="options"><button type="button" id="mode"></button><button type="button" id="langue"></button></span></nav>`;
$('#pied').innerHTML = `<p class="nom" data-en="The glass and the score">Le verre et la note</p>
  <p data-en="Machine Learning 1 project, 2026-2027, by Lydia MENDJOUR and Abir OUADHOUR.">Projet Machine Learning 1, 2026-2027, par Lydia MENDJOUR et Abir OUADHOUR.</p>
  <p><a href="projet.html#photos" data-en="Photo credits">Crédits des photos</a></p>`;
$('#menu').addEventListener('click', e => { const o = document.body.classList.toggle('menu-ouvert'); e.currentTarget.setAttribute('aria-expanded', o); });

// Langue : le français est dans la page, l'anglais dans data-en
const auChangement = [];
function traduire() {
  document.documentElement.lang = langue;
  for (const e of $$('[data-en]')) {
    e.dataset.fr ??= e.textContent;
    e.textContent = langue === 'fr' ? e.dataset.fr : e.dataset.en;
  }
  $('#langue').textContent = L('English', 'Français');
  $('#langue').lang = L('en', 'fr');
  nommerMode();
  auChangement.forEach(f => f());
}
$('#langue').addEventListener('click', () => { langue = L('en', 'fr'); garde.ecrire('langue', langue); traduire(); });

const racine = document.documentElement;
function nommerMode() { $('#mode').textContent = racine.dataset.mode === 'sombre' ? L('Mode clair', 'Light mode') : L('Mode sombre', 'Dark mode'); }
$('#mode').addEventListener('click', () => {
  racine.dataset.mode = racine.dataset.mode === 'sombre' ? 'clair' : 'sombre';
  garde.ecrire('mode', racine.dataset.mode); nommerMode();
});

// Verre animé : creerVerre(élément) puis .niveau(p) ou await .verser(p)
let numeroVerre = 0;
function creerVerre(el, {repere = null} = {}) {
  const id = `v${numeroVerre++}`, vague = s => `M-400 10 Q-350 ${s} -300 10 ${Array.from({length: 11}, (_, i) => `T${i * 100 - 200} 10`).join(' ')} V460 H-400 Z`;
  const y = p => 326 - 282 * p;
  el.innerHTML = `<svg viewBox="0 0 400 560" aria-hidden="true"><defs>
    <clipPath id="${id}c"><path d="M92 34 C58 170 84 318 200 326 C316 318 342 170 308 34 Z"/></clipPath>
    <linearGradient id="${id}r" x1="0" x2="1"><stop offset="0" class="r1"/><stop offset="1" class="r2"/></linearGradient></defs>
    <ellipse cx="200" cy="536" rx="120" ry="12" class="ombre"/>
    <path class="pied" d="M193 326 C196 400 196 470 190 500 C160 512 118 516 108 526 C108 534 292 534 292 526 C282 516 240 512 210 500 C204 470 204 400 207 326 Z"/>
    <path class="coupe" d="M92 34 C58 170 84 318 200 326 C316 318 342 170 308 34 Z"/>
    <g clip-path="url(#${id}c)"><g class="liquide"><path class="vague arriere" fill="url(#${id}r)" d="${vague(-2)}"/><path class="vague avant" fill="url(#${id}r)" d="${vague(22)}"/>
      ${Array.from({length: 9}, (_, i) => `<circle class="bulle" r="${2 + i % 3}" cx="${135 + (i * 37) % 130}" cy="${70 + (i * 53) % 150}" style="animation-delay:${-i * .7}s"/>`).join('')}</g>
    <path class="reflet" d="M112 60 C92 170 104 262 152 300 C122 252 118 160 132 60 Z"/></g>
    <rect class="jet" x="193" y="-420" width="14" height="746" rx="7" fill="url(#${id}r)"/>
    <path class="bord" d="M92 34 C58 170 84 318 200 326 C316 318 342 170 308 34"/><ellipse class="bord" cx="200" cy="34" rx="108" ry="9"/>
    ${repere === null ? '' : `<g class="repere" transform="translate(0 ${y(repere)})"><line x1="60" x2="340"/><text x="346" y="5" data-en="cut-off">seuil</text></g>`}</svg>`;
  const liquide = $('.liquide', el), jet = $('.jet', el);
  const verre = {
    niveau(p) { liquide.style.transform = `translateY(${p <= 0 ? 345 : y(p) - 10}px)`; },
    async verser(p, duree = 1900) {
      el.classList.add('verse');
      liquide.style.transition = 'none'; verre.niveau(0); void liquide.getBoundingClientRect();
      if (!calme) jet.animate([{transform: 'translateY(-760px)', opacity: 1}, {transform: 'none', opacity: 1, offset: .16}, {transform: 'none', opacity: 1, offset: .82}, {transform: 'translateY(760px)', opacity: 0}], {duration: duree + 500, easing: 'ease-in'});
      await pause(330);
      liquide.style.transition = calme ? 'none' : `transform ${duree}ms cubic-bezier(.3,.1,.3,1.15)`;
      verre.niveau(p);
      await pause(duree);
      liquide.style.transition = ''; el.classList.remove('verse');
    },
  };
  verre.niveau(0);
  return verre;
}

/** Part des vins de test à qui le modèle donne une moins bonne note que p (de 0 à 1). */
const rang = p => DONNEES.rangs.filter(q => q < p).length / DONNEES.rangs.length;
/** Rang traduit en étoiles, de 0,5 à 5. */
const etoilesDe = p => Math.max(.5, Math.round(10 * rang(p)) / 2);
const etoiles = n => `<span class="etoiles" role="img" aria-label="${nombre(n, 1)} ${L('étoiles sur 5', 'stars out of 5')}" style="--n:${n}"></span>`;
/** Bouteille dessinée, avec son étiquette. */
const bouteille = (titre, sous) => `<svg class="bouteille" viewBox="0 0 120 400" aria-hidden="true">
  <path class="corps" d="M46 14h28v96c0 22 34 34 34 78v192q0 14-14 14H26q-14 0-14-14V188c0-44 34-56 34-78z"/>
  <path class="capsule" d="M44 6h32v76H44z"/><path class="eclat" d="M24 192c0-32 26-44 30-72v262H24z"/>
  <rect x="12" y="222" width="96" height="112" fill="#fbf4ea"/><path d="M20 230h80M20 326h80" stroke="#a3213f" stroke-width="1.5"/>
  <text x="60" y="272" class="titre">${titre}</text><text x="60" y="296" class="sous">${sous}</text></svg>`;

/** Gouttes projetées autour d'un élément. */
function eclabousser(el) {
  if (calme) return;
  const b = el.getBoundingClientRect();
  for (let i = 0; i < 26; i++) {
    const g = document.createElement('i'), a = Math.PI * (1.05 + .9 * Math.random()), d = 120 + 260 * Math.random();
    g.className = 'goutte'; g.style.cssText = `left:${b.left + b.width / 2}px;top:${b.top + b.height * .35}px;--t:${6 + 14 * Math.random()}px`;
    document.body.append(g);
    g.animate([{transform: 'translate(0,0) scale(1)', opacity: 1}, {transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`, opacity: 1, offset: .45, easing: 'ease-in'},
      {transform: `translate(${Math.cos(a) * d * 1.5}px,${Math.sin(a) * d + 460}px) scale(.5)`, opacity: 0}], {duration: 1300 + 700 * Math.random(), easing: 'cubic-bezier(.1,.7,.4,1)'}).onfinish = () => g.remove();
  }
}

/** Fait défiler un nombre jusqu'à sa valeur. */
function compter(el, cible, duree = 900, decimales = 0) {
  const de = Number(el.dataset.valeur || 0), t0 = performance.now();
  el.dataset.valeur = cible; cancelAnimationFrame(el.image);
  const pas = t => {
    const k = calme ? 1 : Math.min(1, (t - t0) / duree), e = 1 - (1 - k) ** 3;
    el.textContent = nombre(de + (cible - de) * e, decimales);
    if (k < 1) el.image = requestAnimationFrame(pas);
  };
  pas(t0);
}

// Apparition au défilement (sans JavaScript, tout reste visible)
document.body.classList.add('anime');
const veilleur = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add('vu'); veilleur.unobserve(x.target); } }), {threshold: .18});
const surveiller = () => $$('.monte:not(.vu)').forEach(e => veilleur.observe(e));
