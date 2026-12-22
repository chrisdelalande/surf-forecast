/* Écran d'ouverture : une houle arrive, se dresse et déferle. Au sommet, sa silhouette est celle de l'icône.
   Dessin sur un canvas, dans le repère de l'icône (512 x 512). Tout dépend du temps écoulé : aucun état à garder. */
const WAVE = (() => {
  const SKY = '#f4b04f', DEEP = '#103f45', MID = '#1f6a6c', LIGHT = '#63b0a6', FOAM = '#fffaf0';
  /* Trois poses, mêmes points : 7 pour le dos jusqu'à la lèvre, 8 pour l'intérieur, de la lèvre au creux */
  const POSES = [
    [[-60, 390], [40, 384], [120, 372], [200, 356], [270, 346], [310, 344], [340, 347], [350, 350], [360, 353], [372, 357], [386, 362], [402, 367], [424, 373], [460, 378], [512, 380]],
    [[-60, 391], [30, 384], [110, 332], [180, 250], [250, 188], [300, 168], [342, 184], [330, 194], [318, 212], [306, 240], [302, 278], [312, 316], [342, 350], [410, 374], [512, 380]],
    [[-60, 393], [40, 380], [104, 280], [160, 176], [250, 112], [350, 102], [452, 192], [400, 166], [340, 164], [276, 194], [244, 252], [250, 312], [292, 356], [390, 382], [512, 380]]
  ];
  const mix = (a, b, k) => a + (b - a) * k, clamp = x => Math.max(0, Math.min(1, x)), smooth = x => x * x * (3 - 2 * x);
  function pose(k) {
    const i = Math.min(1, Math.floor(k)), f = k - i;
    return POSES[i].map((p, n) => [mix(p[0], POSES[i + 1][n][0], f), mix(p[1], POSES[i + 1][n][1], f)]);
  }
  /* Courbe lisse qui passe par tous les points (Catmull-Rom) */
  function curve(g, pts, start = true) {
    if (start) g.moveTo(pts[0][0], pts[0][1]); else g.lineTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
      g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
  }
  const at = (pts, t) => { const x = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)); return [mix(pts[i][0], pts[i + 1][0], x - i), mix(pts[i][1], pts[i + 1][1], x - i)]; };
  const blob = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, Math.max(0, r), 0, 7); };
  const rnd = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); };

  /* t : secondes depuis l'ouverture. out : 0 à 1, la vague traverse l'écran et découvre l'accueil */
  function draw(g, W, H, t, out) {
    const S = Math.min(W, 480) / 400, rise = smooth(clamp((t - .1) / 1.6)), k = rise * 2, power = clamp((k - 1.25) / .75);
    g.clearRect(0, 0, W, H); g.fillStyle = SKY; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2 - 290 * S, H * .6 - 380 * S); g.scale(S, S);
    const left = -(W / 2) / S - 60, right = 640 - left, bottom = 380 + H / S;

    const sun = mix(470, 250, smooth(clamp((t - .3) / 1.7)));
    g.fillStyle = '#fffaf033'; g.beginPath(); blob(g, 372, sun, 92 + Math.sin(t * 1.6) * 5); g.fill();
    g.fillStyle = FOAM; g.beginPath(); blob(g, 372, sun, 62); g.fill();
    /* houle au loin */
    const swell = (y, amp, len, speed, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(left, bottom); for (let x = left; x <= right + 8; x += 8) g.lineTo(x, y + Math.sin((x - t * speed) / len) * amp + Math.sin((x - t * speed * .6) / len * 2.3) * amp * .3); g.lineTo(right + 8, bottom); g.fill(); };
    swell(360, 5, 52, 40, LIGHT); swell(371, 5, 38, 62, MID);

    /* la vague */
    g.save(); g.translate(mix(-250, 0, smooth(clamp(t / 1.7))) + Math.sin(t * 1.5) * 4, 0);
    const pts = pose(k).map((p, i) => [p[0] + Math.sin(t * 2.6 + i * .7) * 3 * power, p[1] + Math.cos(t * 2.2 + i * .9) * 3 * power]);
    const back = pts.slice(0, 7), face = pts.slice(6).reverse();   // les deux finissent à la lèvre
    g.fillStyle = DEEP; g.beginPath(); curve(g, [[left - 300, 392], ...pts, [right + 300, 380]]); g.lineTo(right + 300, bottom); g.lineTo(left - 300, bottom); g.fill();
    /* l'eau aspirée remonte la paroi jusqu'à la lèvre */
    g.lineCap = 'round';
    for (let n = 0; n < 7; n++) {
      const q = .1 + n * .115, line = [];
      for (let i = 0; i <= 14; i++) { const u = .2 + i / 14 * .74, a = at(back, u), b = at(face, u); line.push([mix(b[0], a[0], q * (1 - u * .15)), mix(b[1], a[1], q * (1 - u * .15))]); }
      g.strokeStyle = n % 2 ? MID : LIGHT; g.globalAlpha = clamp(k - .5) * (n % 2 ? .95 : .85 - n * .07); g.lineWidth = n % 2 ? 9 : 5;
      g.setLineDash([70 + rnd(n) * 90, 34 + rnd(n + 9) * 40]); g.lineDashOffset = -t * (150 - n * 9) - n * 47;
      g.beginPath(); curve(g, line); g.stroke();
    }
    g.setLineDash([]); g.globalAlpha = 1;
    /* l'écume : la crête, puis les paquets qui tombent de la lèvre et explosent dans le creux */
    g.fillStyle = FOAM; g.beginPath();
    for (let i = 0; i < 26; i++) { const u = .6 + i / 25 * .4, p = at(back, u); blob(g, p[0], p[1] + 2, power * (4 + 12 * Math.pow((u - .6) / .4, .8)) * (.8 + .3 * Math.sin(t * 5 + i * 1.9))); }
    const tip = pts[6];
    for (let i = 0; i < 26; i++) {
      const f = (t * (.75 + rnd(i) * .35) + rnd(i + 40)) % 1, drop = 188 * f * f;
      blob(g, tip[0] - 14 + rnd(i + 7) * 26 + f * (rnd(i + 3) - .35) * 46, tip[1] + 6 + drop, power * (11 - 5 * f) * (.55 + rnd(i + 5) * .6));
    }
    for (let i = 0; i < 30; i++) {
      const f = (t * (.8 + rnd(i + 11) * .5) + rnd(i + 60)) % 1, dx = (rnd(i + 21) - .45) * 150;
      blob(g, tip[0] + 6 + dx * f, 382 - Math.sin(f * Math.PI) * (20 + rnd(i + 31) * 62) * (1 - Math.abs(dx) / 160), power * 13 * (1 - f) * (.5 + rnd(i + 17) * .7));
    }
    for (let i = 0; i < 16; i++) blob(g, tip[0] - 62 + i * 9, 384 + Math.sin(t * 4 + i) * 3, power * (9 + 5 * Math.sin(t * 6 + i * 2.1)) * Math.sin((i + 1) / 17 * Math.PI));
    g.fill();
    g.restore();
    swell(412, 6, 60, 88, DEEP); swell(440, 7, 74, 120, '#0c3339');
    g.restore();

    if (!out) return;
    /* le mur d'eau : tout ce qu'il a dépassé est effacé, l'accueil apparaît derrière son écume */
    const head = mix(-W * .15, W * 2.1, out), edge = (y, o, a) => o - Math.pow(y / H, 1.5) * W * .4 + Math.sin(y / 90 + t * 6) * a + Math.sin(y / 31 - t * 5) * a * .35;
    const wall = (o, a) => { g.beginPath(); g.moveTo(-W * 2, 0); for (let y = 0; y <= H + 20; y += 10) g.lineTo(edge(y, o, a), y); g.lineTo(-W * 2, H + 20); g.fill(); };
    g.fillStyle = LIGHT; wall(head + 16, 12); g.fillStyle = MID; wall(head - 12, 13); g.fillStyle = DEEP; wall(head - 52, 16);
    const tail = head - W * .72;
    g.fillStyle = FOAM; wall(tail + 34, 13); g.beginPath();
    for (let i = 0; i < 54; i++) { const y = i / 53 * H; blob(g, edge(y, tail + 34, 13) + rnd(i) * 14 - 6, y, 9 + rnd(i + 5) * 17); } g.fill();
    g.globalCompositeOperation = 'destination-out'; wall(tail, 15); g.globalCompositeOperation = 'source-over';
  }

  let quit = 0, off = null;
  function start(cv) {
    const box = cv.parentElement, g = cv.getContext('2d'), t0 = performance.now(), dpr = Math.min(2, devicePixelRatio || 1);
    const frame = now => {
      const W = box.clientWidth, H = box.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const out = quit ? clamp((now - quit) / 1050) : 0;
      draw(g, W, H, REDUCED ? 2.2 : Math.max(0, now - t0) / 1000, REDUCED ? 0 : out * out * (1.6 - .6 * out));
      if (out === 1) { box.classList.add('off'); off(); return; }
      if (!REDUCED || quit) requestAnimationFrame(frame);
    };
    frame(t0); box.classList.add('live');
    /* rend la main dès que la vague a commencé à découvrir l'accueil */
    return { leave: () => new Promise(r => { off = r; quit = performance.now(); if (REDUCED) requestAnimationFrame(frame); }) };
  }
  return { start, draw };
})();
