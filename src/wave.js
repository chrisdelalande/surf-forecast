/* L'eau du site, dessinée sur un canvas à partir du seul temps écoulé. Une forme, un mouvement.
   draw : la vague de l'icône qui se forme autour du soleil, écran d'ouverture. Repère de l'icône (512 x 512).
   name : « nalugo » sous la vague, chaque lettre se soulève au passage de la houle.
   water : la mer qui monte dans un en-tête quand on tire la page pour actualiser.
   Ce fichier est chargé seul, juste après l'écran d'ouverture (voir build.py) : la vague part sans attendre le reste. */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WAVE = (() => {
  const SKY = '#f4b04f', DEEP = '#0e4358', CREAM = '#fffaf0';
  /* Quatre poses : mer calme, houle ronde qui arrive, houle qui se cambre, vague de l'icône. Chaque ligne est un tronçon de courbe de Bézier :
     deux poignées puis le point d'arrivée. Quatre tronçons du dos jusqu'à la lèvre, trois de la lèvre au creux.
     Dans la deuxième, aucun angle : la lèvre n'apparaît que quand la houle se cambre */
  const POSES = [
    [[-90, 392, -40, 391, 0, 388], [36, 385, 64, 384, 100, 380], [160, 373, 230, 364, 290, 364], [312, 364, 332, 365, 350, 367],
      [354, 367.5, 358, 368, 362, 368.6], [370, 369.8, 380, 371, 392, 373], [414, 376, 440, 381, 480, 381]],
    [[-90, 392, -40, 391, 0, 386], [40, 380, 80, 362, 115, 342], [155, 319, 195, 304, 235, 304], [265, 304, 290, 312, 312, 324],
      [318, 327.3, 324, 331, 330, 334.5], [345, 343.5, 358, 352, 372, 359], [400, 373, 435, 381, 480, 381]],
    [[-90, 392, -40, 391, 0, 382], [50, 371, 72, 330, 110, 290], [158, 240, 230, 158, 292, 156], [316, 155, 334, 162, 348, 176],
      [338, 182, 328, 194, 322, 208], [308, 240, 300, 268, 308, 300], [320, 350, 370, 381, 450, 381]],
    [[-90, 392, -40, 392, 0, 384], [62, 372, 84, 290, 116, 214], [154, 124, 246, 72, 338, 78], [408, 83, 450, 130, 463, 186],
      [424, 162, 378, 156, 338, 168], [278, 186, 248, 246, 259, 302], [271, 362, 345, 382, 440, 382]]
  ];
  const mix = (a, b, k) => a + (b - a) * k, clamp = x => Math.max(0, Math.min(1, x));
  /* k : 0 à 3, d'une pose à l'autre. Une courbe continue passe par les quatre (Catmull-Rom) : le mouvement n'a pas d'à-coup */
  function pose(k) {
    const i = Math.min(2, Math.floor(k)), u = k - i, P = n => POSES[Math.min(3, n)];
    const A = POSES[i - 1], B = P(i), C = P(i + 1), D = P(i + 2);   // pas de pose avant la première : on prolonge, pour partir sans élan mou
    const spline = (a, b, c, d) => b + u / 2 * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    return B.map((p, n) => p.map((v, j) => spline(A ? A[n][j] : 2 * v - C[n][j], v, C[n][j], D[n][j])));
  }
  /* Le ciel, le soleil et la vague. up : 0 = mer calme, 1 = vague dressée. sink : léger creux de la respiration */
  function scene(g, w, h, up, sink = 0) {
    g.fillStyle = CREAM; g.beginPath(); g.arc(356, 264, 62, 0, 7); g.fill();
    g.save(); g.translate(mix(-190, 0, up), 0); g.fillStyle = DEEP; g.beginPath();
    g.moveTo(-w - 200, 392); g.lineTo(-160, 392); pose(up * 3 - sink).forEach(c => g.bezierCurveTo(...c)); g.bezierCurveTo(600, 382, 700, 380, w + 900, 380);
    g.lineTo(w + 900, h); g.lineTo(-w - 200, h); g.fill(); g.restore();
  }
  /* iOS montre déjà la mer calme avant la page (img/ouverture-*.png) : la vague doit bouger dès sa première image, sinon l'appli semble figée.
     D'où un départ franc, puis un ralenti */
  const rise = x => 1 - (1 - x) * (1 - x);
  /* t : secondes depuis l'ouverture. La vague se forme en 1,4 s, puis respire tant que les données chargent */
  function draw(g, W, H, t) {
    const S = Math.min(W, 480) / 430;
    g.fillStyle = SKY; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2 - 282 * S, H * .58 - 380 * S); g.scale(S, S);
    scene(g, W / S, H * 3, rise(clamp(t / 1.4)), t > 1.4 ? .07 * (1 - Math.cos((t - 1.4) * 2)) : 0);
    g.restore();
  }
  /* Le nom, en Comfortaa 700 (licence libre OFL). Les lettres sont des tracés : aucune police à télécharger, et le même dessin partout.
     Une ligne par lettre : le milieu de la lettre, puis son contour, pour un écran de 390 points. Le zéro est le milieu du mot, sur la ligne d'écriture */
  const LETTERS = [
    [-87.0, 'M-74.5 0.1Q-75.9 0.1 -76.7 -0.8Q-77.6 -1.7 -77.6 -3V-17.9Q-77.6 -21.4 -78.9 -23.5Q-80.2 -25.7 -82.3 -26.8Q-84.5 -27.8 -87.2 -27.8Q-89.8 -27.8 -91.8 -26.8Q-93.9 -25.8 -95.1 -24.1Q-96.3 -22.3 -96.3 -20.1H-100.1Q-100.1 -23.9 -98.3 -26.9Q-96.4 -29.9 -93.2 -31.7Q-90 -33.4 -86 -33.4Q-81.9 -33.4 -78.6 -31.6Q-75.3 -29.8 -73.4 -26.4Q-71.5 -22.9 -71.5 -17.9V-3Q-71.5 -1.7 -72.3 -0.8Q-73.2 0.1 -74.5 0.1ZM-99.4 0.1Q-100.7 0.1 -101.6 -0.8Q-102.5 -1.7 -102.5 -3V-30Q-102.5 -31.4 -101.6 -32.3Q-100.7 -33.1 -99.4 -33.1Q-98 -33.1 -97.2 -32.3Q-96.3 -31.4 -96.3 -30V-3Q-96.3 -1.7 -97.2 -0.8Q-98 0.1 -99.4 0.1Z'],
    [-48.1, 'M-49.2 0.2Q-53.7 0.2 -57.2 -2Q-60.7 -4.2 -62.7 -8Q-64.7 -11.7 -64.7 -16.5Q-64.7 -21.3 -62.5 -25.1Q-60.3 -28.9 -56.5 -31.1Q-52.7 -33.3 -48 -33.3Q-43.3 -33.3 -39.6 -31.1Q-35.8 -28.9 -33.6 -25.1Q-31.4 -21.3 -31.4 -16.5H-33.7Q-33.7 -11.7 -35.8 -8Q-37.8 -4.2 -41.3 -2Q-44.8 0.2 -49.2 0.2ZM-48 -5.2Q-44.9 -5.2 -42.5 -6.7Q-40.1 -8.2 -38.7 -10.7Q-37.3 -13.3 -37.3 -16.5Q-37.3 -19.8 -38.7 -22.4Q-40.1 -24.9 -42.5 -26.4Q-44.9 -27.9 -48 -27.9Q-51.1 -27.9 -53.5 -26.4Q-56 -24.9 -57.4 -22.4Q-58.8 -19.8 -58.8 -16.5Q-58.8 -13.3 -57.4 -10.7Q-56 -8.2 -53.5 -6.7Q-51.1 -5.2 -48 -5.2ZM-34.5 0.1Q-35.8 0.1 -36.7 -0.8Q-37.6 -1.7 -37.6 -3V-12.3L-36.4 -18.7L-31.4 -16.5V-3Q-31.4 -1.7 -32.3 -0.8Q-33.1 0.1 -34.5 0.1Z'],
    [-18.6, 'M-16.1 0Q-18.8 0 -20.9 -1.5Q-22.9 -2.9 -24.1 -5.4Q-25.2 -7.9 -25.2 -11.2V-44.2Q-25.2 -45.6 -24.4 -46.4Q-23.5 -47.3 -22.2 -47.3Q-20.9 -47.3 -20 -46.4Q-19.2 -45.6 -19.2 -44.2V-11.2Q-19.2 -9 -18.3 -7.5Q-17.5 -6.1 -16.1 -6.1H-14.6Q-13.4 -6.1 -12.6 -5.2Q-11.9 -4.4 -11.9 -3Q-11.9 -1.7 -13 -0.8Q-14.2 0 -16 0Z'],
    [7.2, 'M6.3 0.3Q2.1 0.3 -1.2 -1.5Q-4.5 -3.3 -6.4 -6.7Q-8.3 -10.2 -8.3 -15.2V-30.1Q-8.3 -31.4 -7.4 -32.3Q-6.6 -33.2 -5.2 -33.2Q-3.9 -33.2 -3 -32.3Q-2.1 -31.4 -2.1 -30.1V-15.2Q-2.1 -11.8 -0.9 -9.6Q0.4 -7.4 2.6 -6.3Q4.8 -5.3 7.5 -5.3Q10.1 -5.3 12.1 -6.3Q14.1 -7.3 15.3 -9.1Q16.6 -10.8 16.6 -13H20.4Q20.4 -9.3 18.5 -6.2Q16.7 -3.2 13.5 -1.5Q10.3 0.3 6.3 0.3ZM19.6 0Q18.3 0 17.4 -0.9Q16.6 -1.8 16.6 -3.1V-30.1Q16.6 -31.5 17.4 -32.3Q18.3 -33.2 19.6 -33.2Q21 -33.2 21.9 -32.3Q22.7 -31.5 22.7 -30.1V-3.1Q22.7 -1.8 21.9 -0.9Q21 0 19.6 0Z'],
    [46.8, 'M45.6 0.2Q41.1 0.2 37.6 -1.9Q34.1 -4.1 32.1 -7.8Q30.1 -11.6 30.1 -16.5Q30.1 -21.5 32.3 -25.3Q34.4 -29.1 38.2 -31.2Q41.9 -33.3 46.8 -33.3Q51.7 -33.3 55.4 -31.2Q59.2 -29.1 61.3 -25.3Q63.5 -21.5 63.5 -16.5H59.9Q59.9 -11.6 58 -7.8Q56.2 -4.1 53 -1.9Q49.8 0.2 45.6 0.2ZM46.7 13.7Q42.4 13.7 38.6 12Q34.9 10.3 32.3 7.1Q31.5 6.1 31.7 5Q31.9 3.9 32.9 3.2Q34 2.5 35.2 2.7Q36.3 3 37.1 3.9Q38.7 6 41.2 7.1Q43.7 8.3 46.8 8.3Q49.7 8.3 52.2 6.9Q54.6 5.5 56.1 2.8Q57.5 0.1 57.5 -3.9V-12.5L59.5 -17.8L63.5 -16.5V-3.4Q63.5 1.3 61.3 5.2Q59.2 9.1 55.4 11.4Q51.7 13.7 46.7 13.7ZM46.8 -5.2Q50 -5.2 52.4 -6.7Q54.8 -8.1 56.2 -10.7Q57.5 -13.2 57.5 -16.5Q57.5 -19.9 56.2 -22.4Q54.8 -25 52.4 -26.4Q50 -27.9 46.8 -27.9Q43.7 -27.9 41.2 -26.4Q38.8 -25 37.4 -22.4Q36 -19.9 36 -16.5Q36 -13.2 37.4 -10.7Q38.8 -8.1 41.2 -6.7Q43.7 -5.2 46.8 -5.2Z'],
    [85.8, 'M85.9 0.2Q81 0.2 77.2 -1.9Q73.4 -4.1 71.3 -7.8Q69.2 -11.6 69.2 -16.5Q69.2 -21.5 71.3 -25.3Q73.4 -29.1 77.2 -31.2Q81 -33.3 85.9 -33.3Q90.7 -33.3 94.5 -31.2Q98.2 -29.1 100.4 -25.3Q102.5 -21.5 102.5 -16.5Q102.5 -11.6 100.4 -7.8Q98.3 -4.1 94.5 -1.9Q90.8 0.2 85.9 0.2ZM85.9 -5.2Q89 -5.2 91.4 -6.7Q93.8 -8.1 95.2 -10.7Q96.6 -13.2 96.6 -16.5Q96.6 -19.9 95.2 -22.4Q93.8 -25 91.4 -26.4Q89 -27.9 85.9 -27.9Q82.7 -27.9 80.3 -26.4Q77.9 -25 76.5 -22.4Q75.1 -19.9 75.1 -16.5Q75.1 -13.2 76.5 -10.7Q77.9 -8.1 80.3 -6.7Q82.7 -5.2 85.9 -5.2Z']
  ].map(([x, d]) => [x, new Path2D(d)]);
  function name(g, W, H, t) {
    const S = Math.min(W, 480) / 390, up = rise(clamp(t / 1.4)), float = t > 1.4 ? 2 * Math.sin((t - 1.4) * 2) : 0;
    const crest = W * (1.1 * up - .52);   // la houle traverse le mot de gauche à droite, au rythme de la vague
    g.fillStyle = CREAM;
    LETTERS.forEach(([x, path]) => {
      const d = (x * S - crest) / (W * .2), lift = 13 * Math.exp(-d * d) + float;
      g.save(); g.translate(W / 2, H * .58 + (128 - lift) * S); g.scale(S, S); g.fill(path); g.restore();
    });
  }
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
  /* Le temps avance image par image, de 34 ms au plus : si le téléphone est occupé, la vague ralentit au lieu de sauter.
     done : tenue quand la vague est dressée */
  function start(cv) {
    const box = cv.parentElement, g = cv.getContext('2d'), dpr = Math.min(3, devicePixelRatio || 1);
    let on = true, t = 0, last = 0, up;
    const done = new Promise(r => { up = r; });
    const frame = now => {
      if (!on) return;
      if (last) t += Math.min(34, now - last) / 1000;
      last = now;
      const W = box.clientWidth, H = box.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const at = REDUCED ? 1.4 : t;
      draw(g, W, H, at); name(g, W, H, at);
      if (REDUCED) { setTimeout(up, 500); return; }
      if (t > 1.45) up();
      requestAnimationFrame(frame);
    };
    frame(0);
    return { done, stop: () => { on = false; } };
  }
  return { start, water };
})();
const OPENING = WAVE.start(document.querySelector('#splash canvas'));
