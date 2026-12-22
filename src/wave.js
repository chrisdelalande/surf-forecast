/* La vague de l'icône, qui se dresse autour du soleil : écran d'ouverture (draw) et petite icône d'actualisation (icon).
   Une forme, un mouvement. Dessin sur un canvas, dans le repère de l'icône (512 x 512), à partir du seul temps écoulé. */
const WAVE = (() => {
  const SKY = '#f4b04f', DEEP = '#103f45', CREAM = '#fffaf0';
  /* Trois poses : mer calme, houle qui se dresse, vague de l'icône. Chaque ligne est un tronçon de courbe de Bézier :
     deux poignées puis le point d'arrivée. Quatre tronçons du dos jusqu'à la lèvre, trois de la lèvre au creux. */
  const POSES = [
    [[-90, 392, -40, 391, 0, 388], [36, 385, 64, 384, 100, 380], [160, 373, 230, 364, 290, 364], [312, 364, 332, 365, 350, 367],
      [354, 367.5, 358, 368, 362, 368.6], [370, 369.8, 380, 371, 392, 373], [414, 376, 440, 381, 480, 381]],
    [[-90, 392, -40, 391, 0, 382], [50, 371, 72, 330, 110, 290], [158, 240, 230, 158, 292, 156], [316, 155, 334, 162, 348, 176],
      [338, 182, 328, 194, 322, 208], [308, 240, 300, 268, 308, 300], [320, 350, 370, 381, 450, 381]],
    [[-90, 392, -40, 392, 0, 384], [62, 372, 84, 290, 116, 214], [154, 124, 246, 72, 338, 78], [408, 83, 450, 130, 463, 186],
      [424, 162, 378, 156, 338, 168], [278, 186, 248, 246, 259, 302], [271, 362, 345, 382, 440, 382]]
  ];
  const mix = (a, b, k) => a + (b - a) * k, clamp = x => Math.max(0, Math.min(1, x)), smooth = x => x * x * (3 - 2 * x);
  /* k : 0 à 2, d'une pose à la suivante */
  function pose(k) {
    const i = Math.min(1, Math.floor(k));
    return POSES[i].map((c, n) => c.map((v, j) => mix(v, POSES[i + 1][n][j], k - i)));
  }
  /* Le ciel, le soleil et la vague. up : 0 = mer calme, 1 = vague dressée. sink : léger creux de la respiration */
  function scene(g, w, h, up, sink = 0) {
    g.fillStyle = CREAM; g.beginPath(); g.arc(356, 264, 62, 0, 7); g.fill();
    g.save(); g.translate(mix(-190, 0, up), 0); g.fillStyle = DEEP; g.beginPath();
    g.moveTo(-w - 200, 392); g.lineTo(-160, 392); pose(up * 2 - sink).forEach(c => g.bezierCurveTo(...c)); g.bezierCurveTo(600, 382, 700, 380, w + 900, 380);
    g.lineTo(w + 900, h); g.lineTo(-w - 200, h); g.fill(); g.restore();
  }
  /* t : secondes depuis l'ouverture. La vague monte en 1,6 s, puis respire tant que les données chargent */
  function draw(g, W, H, t) {
    const S = Math.min(W, 480) / 430;
    g.fillStyle = SKY; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2 - 282 * S, H * .58 - 380 * S); g.scale(S, S);
    scene(g, W / S, H * 3, smooth(clamp((t - .1) / 1.5)), t > 1.6 ? .09 * (1 - Math.cos((t - 1.6) * 2)) : 0);
    g.restore();
  }
  /* La même image, cadrée comme l'icône, dans un petit canvas carré */
  function icon(cv, up) {
    const g = cv.getContext('2d'), k = cv.width / 512;
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = SKY; g.fillRect(0, 0, 512, 512); scene(g, 512, 600, smooth(clamp(up)));
  }
  function start(cv) {
    const box = cv.parentElement, g = cv.getContext('2d'), t0 = performance.now(), dpr = Math.min(3, devicePixelRatio || 1);
    let on = true;
    const frame = now => {
      if (!on) return;
      const W = box.clientWidth, H = box.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(g, W, H, REDUCED ? 1.6 : Math.max(0, now - t0) / 1000);
      if (!REDUCED) requestAnimationFrame(frame);
    };
    frame(t0);
    return { stop: () => { on = false; } };
  }
  return { start, draw, icon };
})();
