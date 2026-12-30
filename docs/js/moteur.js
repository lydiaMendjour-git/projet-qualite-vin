// Le modèle, recalculé dans le navigateur : mêmes opérations que scikit-learn.
const MOTEUR = (() => {
  const M = DONNEES.modele, n = M.variables.length;
  const decoder = b => new Float32Array(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer);
  const supports = decoder(M.supports), poids = decoder(M.poids);

  function yeoJohnson(x, l) {
    if (x >= 0) return Math.abs(l) < 1e-12 ? Math.log1p(x) : ((x + 1) ** l - 1) / l;
    return Math.abs(l - 2) < 1e-12 ? -Math.log1p(-x) : -(((1 - x) ** (2 - l) - 1) / (2 - l));
  }

  /** Probabilité que le vin soit bon. */
  function predire(mesures, type) {
    const z = M.variables.map((v, i) => {
      const x = v === 'est_blanc' ? Number(type === 'blanc') : mesures[v];
      return (yeoJohnson((x - M.moyenne[i]) / M.ecart[i], M.lambda[i]) - M.moyenne2[i]) / M.ecart2[i];
    });
    let score = M.constante;
    for (let s = 0, k = 0; s < poids.length; s++) {
      let d = 0;
      for (let i = 0; i < n; i++, k++) { const e = z[i] - supports[k]; d += e * e; }
      score += poids[s] * Math.exp(-M.gamma * d);
    }
    return 1 / (1 + Math.exp(M.a * score + M.b));
  }

  /** Fait varier une mesure à la fois : courbes des curseurs et effet par rapport à un vin typique. */
  function expliquer(mesures, type, points = 21) {
    const p = predire(mesures, type), courbes = {}, effets = {};
    for (const m of DONNEES.mesures) {
      const [a, b] = DONNEES.plages[type][m];
      courbes[m] = Array.from({length: points}, (_, i) => predire({...mesures, [m]: a + (b - a) * i / (points - 1)}, type));
      effets[m] = p - predire({...mesures, [m]: DONNEES.typique[type][m]}, type);
    }
    return {p, courbes, effets};
  }
  return {predire, expliquer, seuil: M.seuil};
})();
if (typeof module !== 'undefined') module.exports = MOTEUR;
