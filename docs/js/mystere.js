{
  const N = 5, verre = creerVerre($('#verre')), MONTREES = ['alcohol', 'density', 'volatile acidity', 'chlorides', 'sulphates', 'residual sugar'];
  let vins, tour, vous, modele, reponses, revele, juge = false;

  function commencer() {
    const melange = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const bons = melange(DONNEES.vinsTest.filter(v => v[1] >= 7)), autres = melange(DONNEES.vinsTest.filter(v => v[1] < 7)), k = 2 + Math.floor(2 * Math.random());
    vins = melange([...bons.slice(0, k), ...autres.slice(0, N - k)]);
    tour = vous = modele = 0; reponses = []; montrer();
  }
  const courant = () => { const v = vins[tour]; return {type: v[0], note: v[1], mesures: Object.fromEntries(DONNEES.mesures.map((m, i) => [m, v[i + 2]]))}; };

  function montrer() {
    revele = null;
    if (tour < N) document.body.dataset.type = vins[tour][0];
    verre.niveau(0); ecrire();
  }
  function ecrire() {
    $('#pastilles').innerHTML = Array.from({length: N}, (_, i) => `<i class="${reponses[i] === undefined ? '' : reponses[i] ? 'juste' : 'faux'}"></i>`).join('');
    const fini = tour >= N;
    $('#mesures').hidden = fini; $('#choix').hidden = fini || !!revele; $('#choix').style.display = fini || revele ? 'none' : ''; $('#suivant').hidden = !fini && !revele;
    if (fini) {
      $('#titre').textContent = L(`Vous : ${vous} sur ${N}. Le modèle : ${modele} sur ${N}.`, `You: ${vous} out of ${N}. The model: ${modele} out of ${N}.`);
      $('#avis').textContent = vous > modele ? L('Vous avez battu le modèle ! Un nez pareil, il faut le mettre au service des caves.', 'You beat the model! A nose like that belongs in a cellar.')
        : vous === modele ? L('Égalité parfaite avec le modèle. Une revanche ?', 'A perfect tie with the model. Rematch?') : L("Le modèle l'emporte cette fois. Un indice : regardez d'abord l'alcool.", 'The model wins this time. A hint: look at alcohol first.');
      $('#suivant').textContent = L('Rejouer', 'Play again');
      return;
    }
    const v = courant(), rouge = v.type === 'rouge';
    $('#titre').textContent = L(`Vin ${tour + 1} sur ${N} : un ${rouge ? 'rouge' : 'blanc'}`, `Wine ${tour + 1} of ${N}: a ${rouge ? 'red' : 'white'}`);
    $('#mesures').innerHTML = MONTREES.map(m => {
      const [a, b] = DONNEES.plages[v.type][m], x = Math.min(1, Math.max(0, (v.mesures[m] - a) / (b - a)));
      return `<li><span>${nomDe(m)}</span><span class="axe"><i style="left:0;width:${(100 * Math.max(.02, x)).toFixed(1)}%"></i></span><b>${avecUnite(m, v.mesures[m])}</b></li>`;
    }).join('');
    if (!revele) { $('#avis').textContent = L(`Chaque barre situe ce vin parmi les ${rouge ? 'rouges' : 'blancs'}, du plus bas au plus haut. Alors, au moins 7 sur 10 ?`, `Each bar places this wine among the ${rouge ? 'reds' : 'whites'}, from lowest to highest. So, at least 7 out of 10?`); return; }
    const {bon, moi, lui, p} = revele;
    $('#avis').textContent = [L(`Les experts ont donné ${v.note} sur 10 : ${bon ? "c'est un bon vin" : "ce n'est pas un bon vin"}.`, `The experts gave it ${v.note} out of 10: ${bon ? 'a good wine' : 'not a good wine'}.`),
      moi ? L('Bien vu !', 'Well spotted!') : L('Raté, cette fois.', 'Missed, this time.'),
      L(`Le modèle lui donnait ${Math.round(100 * p)} % de chances d'être bon : il ${lui ? 'avait raison' : "s'est trompé"}.`, `The model gave it a ${Math.round(100 * p)}% chance of being good: it was ${lui ? 'right' : 'wrong'}.`)].join(' ');
    $('#suivant').textContent = tour === N - 1 ? L('Voir le résultat', 'See the result') : L('Vin suivant', 'Next wine');
  }
  $('#choix').addEventListener('click', async e => {
    const choix = e.target.dataset.choix;
    if (choix === undefined || juge) return;
    juge = true;
    const v = courant(), bon = v.note >= 7, p = MOTEUR.predire(v.mesures, v.type), moi = (choix === '1') === bon, lui = (p >= MOTEUR.seuil) === bon;
    $('#avis').textContent = L('On verse…', 'Pouring…');
    await verre.verser(v.note / 10, 1300);
    reponses.push(moi); vous += moi; modele += lui; revele = {bon, moi, lui, p};
    ecrire(); if (moi) eclabousser($('#verre'));
    juge = false; $('#suivant').focus({preventScroll: true});
  });
  $('#suivant').addEventListener('click', async () => {
    if (tour >= N) return commencer();
    tour++; montrer();
    if (tour === N) { await verre.verser(vous / N, 1300); if (vous >= modele) eclabousser($('#verre')); $('#suivant').focus({preventScroll: true}); }
  });
  auChangement.push(ecrire);
  commencer(); traduire();
}
