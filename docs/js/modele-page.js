{
  const {test, importance, par_note} = DONNEES.resultats, svm = test.SVM;
  const EN = {'Régression logistique': 'Logistic regression', 'Arbre de décision': 'Decision tree'};
  function ecrire() {
    $('#modeles').innerHTML = Object.entries(test).filter(([, r]) => r.AUC > .5).sort((a, b) => b[1].AUC - a[1].AUC).map(([n, r]) =>
      `<li class="${n === 'SVM' ? 'choisi' : ''}"><span>${L(n, EN[n] || n)}</span><span class="axe"><i style="left:0;width:${200 * (r.AUC - .5)}%"></i></span><b>${nombre(r.AUC, 3)}</b></li>`).join('');
    for (const [id, v] of [['rappel', svm.Rappel], ['precision', svm['Précision']]])
      $('#p-' + id).innerHTML = Array.from({length: 100}, (_, i) => `<i class="${i < Math.round(100 * v) ? 'on' : ''}" style="--i:${i}"></i>`).join('');
    $('#t-rappel').textContent = L(`${Math.round(100 * svm.Rappel)} bons vins sur 100`, `${Math.round(100 * svm.Rappel)} out of 100 good wines`);
    $('#t-precision').textContent = L(`${Math.round(100 * svm['Précision'])} vins sur 100`, `${Math.round(100 * svm['Précision'])} out of 100 wines`);
    const e = Object.entries(par_note);
    $('#erreurs').innerHTML = e.map(([n, r]) => `<div class="${n >= 7 ? 'bon' : ''}"><b>${Math.round(100 * r['annoncés bons'])} %</b><i style="--h:${90 * r['annoncés bons']}%"></i></div>`).join('');
    $('#erreurs-pieds').innerHTML = e.map(([n, r]) => `<span>${n}/10<small>${r.vins} ${L('vins', 'wines')}</small></span>`).join('');
    const imp = Object.entries(importance).sort((a, b) => b[1] - a[1]), max = imp[0][1];
    $('#importance').innerHTML = imp.map(([m, v]) => `<li><span>${nomDe(m)}</span><span class="axe"><i style="left:0;width:${100 * v / max}%"></i></span><b>${nombre(v, 3)}</b></li>`).join('');
  }
  auChangement.push(ecrire);
  traduire(); surveiller();
}
