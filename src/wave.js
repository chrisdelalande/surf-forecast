/* La mer qui monte dans un en-tête quand on tire la page pour actualiser, dessinée sur un canvas. Une forme, un mouvement.
   La vague d'ouverture n'est pas ici : elle est en HTML et CSS dans head.html, pour partir sans attendre le JavaScript. */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WAVE = (() => {
  const DEEP = '#103f45';
  /* La mer dans un en-tête de W x H : level = hauteur de l'eau depuis le bas, swell = hauteur de la houle, en pixels.
     Des crêtes serrées et des creux larges, comme une vraie houle. La seconde, plus longue, évite l'effet de motif qui défile */
  function water(g, W, H, level, t, swell = 12) {
    g.clearRect(0, 0, W, H);
    const a = Math.min(swell, level / 2), y = x => {
      const p = x / W * 5.2 - t * 2.3, q = x / W * 2.1 - t * 1.1;
      return H - level - a * (Math.cos(p) + .28 * Math.cos(2 * p) + .5 * Math.cos(q));
    };
    g.fillStyle = DEEP; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) g.lineTo(x, y(x)); g.lineTo(W + 4, H); if (level > 0) g.fill();
    return y;   // la hauteur de la surface en x, pour y découper autre chose
  }
  return { water };
})();
