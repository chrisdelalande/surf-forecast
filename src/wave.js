/* Écran d'ouverture : la vague de l'icône se dresse autour du soleil, puis l'écran s'efface en fondu.
   Une forme, un mouvement. Dessin sur un canvas, dans le repère de l'icône (512 x 512), à partir du seul temps écoulé. */
const WAVE = (() => {
  const SKY = '#f4b04f', DEEP = '#103f45', CREAM = '#fffaf0';
  /* Mer calme, houle qui se dresse, vague de l'icône : mêmes points, du dos de la vague jusqu'au creux */
  const POSES = [
    [[-60, 390], [40, 387], [120, 380], [200, 370], [270, 364], [310, 363], [340, 364], [350, 365], [360, 366], [372, 367], [386, 369], [402, 371], [424, 374], [460, 378], [512, 380]],
    [[-60, 390], [10, 374], [84, 308], [150, 220], [226, 152], [290, 134], [346, 164], [336, 180], [324, 204], [313, 238], [309, 278], [318, 316], [346, 350], [410, 374], [512, 380]],
    [[-60, 390], [6, 356], [66, 252], [128, 136], [236, 58], [356, 54], [474, 178], [414, 164], [352, 166], [294, 196], [264, 252], [268, 310], [304, 354], [390, 380], [512, 380]]
  ];
  const mix = (a, b, k) => a + (b - a) * k, clamp = x => Math.max(0, Math.min(1, x)), smooth = x => x * x * (3 - 2 * x);
  function pose(k) {
    const i = Math.min(1, Math.floor(k)), f = k - i;
    return POSES[i].map((p, n) => [mix(p[0], POSES[i + 1][n][0], f), mix(p[1], POSES[i + 1][n][1], f)]);
  }
  /* Courbe lisse qui passe par tous les points (Catmull-Rom) */
  function curve(g, pts) {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
      g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
  }
  /* t : secondes depuis l'ouverture. La vague monte en 1,6 s, puis respire tant que les données chargent */
  function draw(g, W, H, t) {
    const S = Math.min(W, 480) / 430, w = W / S, up = smooth(clamp((t - .1) / 1.5)), k = up * 2 - (t > 1.6 ? .09 * (1 - Math.cos((t - 1.6) * 2)) : 0);
    g.fillStyle = SKY; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2 - 282 * S, H * .58 - 380 * S); g.scale(S, S);
    g.fillStyle = CREAM; g.beginPath(); g.arc(360, 264, 62, 0, 7); g.fill();
    g.translate(mix(-190, 0, up), 0); g.fillStyle = DEEP; g.beginPath();
    curve(g, [[-w - 200, 392], [-160, 393], ...pose(k), [560, 380], [700, 380], [w + 900, 380]]);
    g.lineTo(w + 900, H * 3); g.lineTo(-w - 200, H * 3); g.fill();
    g.restore();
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
  return { start, draw };
})();
