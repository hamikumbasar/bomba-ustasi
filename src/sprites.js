// Bomba Ustası — çizgi film tarzı vektör çizimler.
// Her çizim 16 birimlik bir karede tasarlanır, ekranın gerçek piksel boyutunda
// (setSize) bir kez çizilip önbelleğe alınır; böylece telefonda da 4K ekranda da
// keskin görünür. Hepsi bu oyuna özgüdür.
(function () {
  'use strict';

  let PX = 64;                 // bir karenin ekrandaki piksel boyu
  const U = 16;                // tasarım birimi: kare 16×16
  const cache = new Map();
  function setSize(px) {
    px = Math.max(8, Math.round(px));
    if (px !== PX) { PX = px; cache.clear(); }
  }
  const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

  // w×h kare boyunda tuval; çizim 16'lık birimlerle yapılır.
  let CX = 8; // çizilen kalıbın yatay ortası (kaş yönü için)
  function mk(w, h, fn) {
    CX = 8 * w;
    const c = document.createElement('canvas');
    c.width = Math.round(PX * w); c.height = Math.round(PX * h);
    const g = c.getContext('2d');
    g.scale(PX / U, PX / U);
    g.lineJoin = 'round'; g.lineCap = 'round';
    fn(g);
    return c;
  }
  const OUT = '#14100e';
  function path(g, fill, stroke = OUT, lw = 0.95) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  }
  function ell(g, cx, cy, rx, ry = rx, rot = 0) { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
  function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
  function lin(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
  function rad(g, x, y, r0, r1, stops) { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
  // Sevimli göz: beyaz + bebek; dx/dy bakış yönü
  function eye(g, x, y, r, dx = 0, dy = 0, lid = 0) {
    r *= 0.82;
    ell(g, x, y, r, r * 0.95); path(g, '#f4efe6', OUT, 0.6);
    ell(g, x + dx * r * 0.3, y + dy * r * 0.3 + 0.1, r * 0.6); path(g, '#120e0c', null);
    // her gözün üstünde kalın, içe eğik kaş
    const l = lid || 0.35;
    const sgn = x < CX ? 1 : -1;
    g.beginPath(); g.moveTo(x - r * 1.3, y - r * 1.25 + (sgn < 0 ? l * r * 1.2 : 0)); g.lineTo(x + r * 1.3, y - r * 1.25 + (sgn > 0 ? l * r * 1.2 : 0));
    g.strokeStyle = OUT; g.lineWidth = 1.1; g.stroke();
  }
  function silhouette(src, col = 'rgba(255,255,255,.92)') {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // ---------- oyuncu: sakar madenci ----------
  const PLAYER_COLORS = [
    { name: 'SARI', H: '#ffc93c', h: '#d99a1c', ui: '#ffc93c', suit: '#3f7fd8' },
    { name: 'KIRMIZI', H: '#ff5b4a', h: '#c4342a', ui: '#ff6a58', suit: '#4a4f63' },
    { name: 'YEŞİL', H: '#57d364', h: '#2f9a3c', ui: '#6ad86a', suit: '#8a5ad0' },
    { name: 'MAVİ', H: '#4aa8ff', h: '#2470c4', ui: '#6ab0ff', suit: '#e07a2a' },
  ];
  function player(i, dir, frame) {
    return memo(`p${i}${dir}${frame}`, () => mk(1, 1, (g) => {
      const c = PLAYER_COLORS[i], side = dir === 'left' || dir === 'right';
      if (dir === 'left') { g.translate(16, 0); g.scale(-1, 1); }
      const step = frame === 0 ? 0 : frame === 1 ? 1 : -1;
      // gölge
      ell(g, 8, 15.2, 4.6, 1.1); path(g, 'rgba(0,0,0,.28)', null);
      // ayaklar (botlar)
      if (side) {
        ell(g, 7 + step * 1.4, 14.2, 2, 1.3); path(g, '#4a2e22');
        ell(g, 9.4 - step * 1.4, 14.2, 2, 1.3); path(g, '#5a3a2a');
      } else {
        ell(g, 5.6, 14.2 - (step > 0 ? 0.7 : 0), 1.9, 1.3); path(g, '#4a2e22');
        ell(g, 10.4, 14.2 - (step < 0 ? 0.7 : 0), 1.9, 1.3); path(g, '#4a2e22');
      }
      // gövde (tulum)
      rr(g, 3.6, 8.6, 8.8, 5.6, 2.8); path(g, c.suit);
      if (dir !== 'up') { rr(g, 5.6, 9.4, 4.8, 2.6, 0.8); path(g, lin(g, 0, 9, 0, 12, [[0, '#ffffff33'], [1, '#00000022']]), OUT, 0.5); }
      // kollar
      const arm = side ? [[side ? 9.8 : 3, 10.4 + step * 0.5]] : [[3.2, 10.6 - step * 0.4], [12.8, 10.6 + step * 0.4]];
      for (const [x, y] of arm) { ell(g, x, y, 1.3, 1.7); path(g, c.suit); ell(g, x, y + 1.6, 1, 0.9); path(g, '#f2c09a'); }
      // kafa
      ell(g, 8, 6.6, 4.4, 3.9); path(g, dir === 'up' ? '#6a4630' : '#f2c09a');
      if (dir === 'down') {
        eye(g, 6.3, 6.7, 1.05, 0, 0.2); eye(g, 9.7, 6.7, 1.05, 0, 0.2);
        // kocaman bıyık
        g.beginPath(); g.moveTo(5.4, 8.9); g.quadraticCurveTo(8, 7.7, 10.6, 8.9); g.quadraticCurveTo(8, 10.2, 5.4, 8.9); path(g, '#5a3626', OUT, 0.5);
        ell(g, 8, 8.1, 0.9, 0.7); path(g, '#e39a7a', OUT, 0.4);
      } else if (side) {
        eye(g, 9.6, 6.6, 1.05, 0.6, 0.1);
        ell(g, 12.2, 7.6, 0.9, 0.75); path(g, '#e39a7a', OUT, 0.4);
        g.beginPath(); g.moveTo(9.8, 9); g.quadraticCurveTo(11.6, 8.2, 12.6, 9); g.quadraticCurveTo(11.4, 10, 9.8, 9); path(g, '#5a3626', OUT, 0.5);
        ell(g, 5.4, 7, 0.9, 1.1); path(g, '#e8b088', OUT, 0.4);
      }
      // baret + kafa lambası
      g.beginPath(); g.moveTo(3.1, 5.6); g.quadraticCurveTo(3.3, 0.9, 8, 0.8); g.quadraticCurveTo(12.7, 0.9, 12.9, 5.6); g.closePath();
      path(g, lin(g, 0, 1, 0, 6, [[0, c.H], [1, c.h]]));
      rr(g, 2.3, 4.9, 11.4, 1.5, 0.75); path(g, c.h);
      ell(g, 6.3, 2.4, 1.6, 0.7, -0.4); path(g, 'rgba(255,255,255,.45)', null);
      if (dir !== 'up') {
        const lx = side ? 11.6 : 8;
        ell(g, lx, 3.6, 1.4, 1.3); path(g, '#dfe6ee');
        ell(g, lx, 3.6, 0.9); path(g, rad(g, lx, 3.6, 0, 1, [[0, '#fffbe0'], [1, '#ffd84a']]), null);
      }
    }));
  }
  const playerFlash = (i, dir, frame) => memo(`pf${i}${dir}${frame}`, () => silhouette(player(i, dir, frame)));
  function helmetIcon(i) {
    return memo('hi' + i, () => mk(1, 1, (g) => {
      const c = PLAYER_COLORS[i];
      g.beginPath(); g.moveTo(2, 11); g.quadraticCurveTo(2.4, 3, 8, 2.8); g.quadraticCurveTo(13.6, 3, 14, 11); g.closePath();
      path(g, lin(g, 0, 3, 0, 11, [[0, c.H], [1, c.h]]), OUT, 1);
      rr(g, 0.8, 10, 14.4, 2.6, 1.3); path(g, c.h, OUT, 1);
      ell(g, 8, 6.4, 2.2); path(g, '#ffe9a0', OUT, 0.8);
      ell(g, 5, 5, 1.8, 0.8, -0.5); path(g, 'rgba(255,255,255,.5)', null);
    }));
  }

  // ---------- dünyalar ----------
  // 1 Göçük · 2 Yer Altı Gölü · 3 Kristal Mağara · 4 Mantar Ormanı · 5 Kök Katmanı
  const WORLD = {
    1: { floor: ['#6f5240', '#6a4e3c'], dot: '#5a4030', light: '#86684f', rock: ['#a59c94', '#6c635c'], crate: ['#c98a52', '#8a5430'] },
    2: { floor: ['#4d6a7c', '#4a6676'], dot: '#3c5666', light: '#6c8a9c', rock: ['#7a92a4', '#4e6474'], crate: ['#6e8a6a', '#46603e'] },
    3: { floor: ['#343a44', '#31363f'], dot: '#262a32', light: '#4a5260', rock: ['#7a838f', '#4c535e'], crate: ['#5f6a78', '#3c444f'] },
    4: { floor: ['#2f5a52', '#2c564e'], dot: '#22463f', light: '#447a6e', rock: ['#5a6a64', '#3a4844'], crate: ['#8a6a4a', '#5e442c'] },
    5: { floor: ['#a37c52', '#9c764e'], dot: '#86603c', light: '#c09a6c', rock: ['#a49c90', '#787064'], crate: ['#9a6a3c', '#6a4626'] },
  };
  function floor(variant, w = 1) {
    return memo(`floor${w}_${variant}`, () => mk(1, 1, (g) => {
      const P = WORLD[w];
      g.fillStyle = P.floor[variant & 1]; g.fillRect(0, 0, 16, 16);
      const r = rng(w * 97 + variant * 13 + 5);
      for (let k = 0; k < 6; k++) { ell(g, r() * 16, r() * 16, 0.5 + r() * 1.1, 0.4 + r() * 0.7); path(g, k % 3 ? P.dot : P.light, null); }
      if (w === 2) { ell(g, 11, 11, 2.6, 1.2); path(g, 'rgba(160,210,240,.35)', null); ell(g, 10.4, 10.7, 1, 0.35); path(g, 'rgba(255,255,255,.4)', null); }
      if (w === 4) for (const [x, y] of [[3, 4], [12, 12]]) { ell(g, x, y, 0.6); path(g, 'rgba(150,255,210,.5)', null); }
      if (w === 5 && variant) { g.beginPath(); g.moveTo(2, 14); g.lineTo(3, 12.6); g.moveTo(3.4, 14); g.lineTo(3.6, 12.2); g.strokeStyle = '#6aa040'; g.lineWidth = 0.6; g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 15.4, 16, 0.6); g.fillRect(15.4, 0, 0.6, 16);
    }));
  }
  function floorShadow() {
    return memo('floorS', () => mk(1, 1, (g) => { g.fillStyle = lin(g, 0, 0, 0, 6, [[0, 'rgba(10,6,4,.42)'], [1, 'rgba(10,6,4,0)']]); g.fillRect(0, 0, 16, 6); }));
  }
  // Yuvarlak, kalın çizgili kaya (sütunlar)
  function boulder(g, P, seed) {
    const r = rng(seed);
    g.beginPath();
    const n = 9;
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2, rad0 = 7.1 + (r() - 0.5) * 0.9;
      const x = 8 + Math.cos(a) * rad0, y = 8.4 + Math.sin(a) * rad0 * 0.92;
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
    path(g, lin(g, 0, 1, 0, 16, [[0, P.rock[0]], [1, P.rock[1]]]), OUT, 0.8);
    ell(g, 5.8, 5, 2.4, 1.2, -0.5); path(g, 'rgba(255,255,255,.28)', null);
    g.beginPath(); g.moveTo(9, 9); g.lineTo(11, 10.4); g.lineTo(10.6, 12.4); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 0.6; g.stroke();
  }
  function pillar(w = 1) {
    return memo('pillar' + w, () => mk(1, 1, (g) => {
      const P = WORLD[w];
      if (w === 4) {             // dev mantar
        rr(g, 6, 7, 4, 8, 1.6); path(g, '#efe4cc');
        g.beginPath(); g.moveTo(1, 8.6); g.quadraticCurveTo(1.6, 1, 8, 1); g.quadraticCurveTo(14.4, 1, 15, 8.6); g.quadraticCurveTo(8, 10.4, 1, 8.6); path(g, lin(g, 0, 1, 0, 9, [[0, '#ff6a5a'], [1, '#c8382c']]));
        for (const [x, y, s] of [[5, 4.6, 1.2], [10.4, 3.6, 1.4], [8, 7, 0.9], [12.6, 6.6, 0.8]]) { ell(g, x, y, s); path(g, '#fff4e8', null); }
        return;
      }
      boulder(g, P, w * 31 + 7);
      if (w === 2) { g.beginPath(); g.moveTo(5.6, 9); g.lineTo(8, 2.6); g.lineTo(10.4, 9); g.closePath(); path(g, '#9ab4c4', OUT, 0.6); }
      if (w === 3) { poly(g, [[9, 9], [10.4, 3.4], [12, 9]]); path(g, '#5fd0e8', OUT, 0.6); poly(g, [[6.4, 10], [7.2, 6.2], [8.4, 10]]); path(g, '#8fe8ff', OUT, 0.6); }
      if (w === 5) { g.beginPath(); g.moveTo(2, 4); g.quadraticCurveTo(6, 6, 7, 2); g.strokeStyle = '#6a4a2a'; g.lineWidth = 1; g.stroke(); }
    }));
  }
  function extra(w = 1, v = 0) {
    return memo(`extra${w}_${v % 3}`, () => mk(1, 1, (g) => {
      if (w === 2) {             // su birikintisi (geçilmez)
        g.fillStyle = WORLD[2].floor[0]; g.fillRect(0, 0, 16, 16);
        rr(g, 1, 1.6, 14, 13, 5); path(g, lin(g, 0, 2, 0, 15, [[0, '#4ab0e0'], [1, '#1e6ea8']]), '#1d3c50', 0.8);
        for (const [x, y] of [[5, 6], [10, 10]]) { g.beginPath(); g.ellipse(x, y, 2, 0.8, 0, Math.PI, Math.PI * 2); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.6; g.stroke(); }
      } else if (w === 3) {      // büyük kristal
        const hue = ['#5fd0e8', '#8fe8ff', '#3fa8c8'][v % 3];
        poly(g, [[3, 15], [5, 5], [8, 1], [11, 5], [13, 15]]); path(g, hue, OUT, 0.8);
        poly(g, [[8, 1], [8, 15], [5, 5]]); path(g, 'rgba(255,255,255,.35)', null);
        poly(g, [[1, 15], [2.4, 10], [4.4, 15]]); path(g, hue, OUT, 0.6);
      } else if (w === 4) {      // parlayan mantar kümesi
        g.fillStyle = 'rgba(120,255,200,.12)'; ell(g, 8, 10, 7.5); g.fill();
        for (const [x, y, s] of [[5, 9, 1], [10.6, 7, 1.2], [8, 12, 0.8]]) {
          rr(g, x - 0.8 * s, y, 1.6 * s, 4.5 * s, 0.6); path(g, '#e8f4e0', OUT, 0.5);
          g.beginPath(); g.ellipse(x, y + 0.4, 3.4 * s, 2.8 * s, 0, Math.PI, Math.PI * 2); g.closePath(); path(g, rad(g, x, y - 1, 0, 3.5 * s, [[0, '#d0fff0'], [1, '#3ad8a8']]), OUT, 0.6);
        }
      } else if (w === 5) {      // kalın kökler
        g.fillStyle = WORLD[5].floor[1]; g.fillRect(0, 0, 16, 16);
        for (const [a, b, c2, d, wd] of [[0, 4, 16, 9, 3.2], [3, 16, 10, 0, 2.6], [0, 13, 16, 12, 2]]) {
          g.beginPath(); g.moveTo(a, b); g.bezierCurveTo(5, b - 3, 11, d + 3, c2, d); g.strokeStyle = OUT; g.lineWidth = wd + 1.2; g.stroke(); g.strokeStyle = '#8a5a34'; g.lineWidth = wd; g.stroke();
        }
      } else {                   // ahşap maden direği
        g.fillStyle = WORLD[1].floor[0]; g.fillRect(0, 0, 16, 16);
        for (const x of [2.4, 11.2]) { rr(g, x, 2, 2.6, 14, 0.6); path(g, '#b07a44'); }
        rr(g, 0.6, 1, 14.8, 3, 0.8); path(g, '#c48a50');
        g.beginPath(); g.moveTo(5, 4); g.lineTo(11, 15); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke(); g.strokeStyle = '#9a6a3a'; g.lineWidth = 1.4; g.stroke();
      }
    }));
  }
  function border(w = 1, v = 0) {
    return memo(`border${w}_${v % 4}`, () => mk(1, 1, (g) => {
      const P = WORLD[w];
      if (w === 2) {
        g.fillStyle = lin(g, 0, 0, 0, 16, [[0, '#2a7ab8'], [1, '#1a5488']]); g.fillRect(0, 0, 16, 16);
        const o = (v % 4) * 1.5;
        for (const y of [4, 10]) { g.beginPath(); for (let x = -2; x <= 18; x += 4) { g.moveTo(x + o, y); g.quadraticCurveTo(x + 1 + o, y - 1.2, x + 2 + o, y); } g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.6; g.stroke(); }
        return;
      }
      g.fillStyle = w === 3 ? '#20242c' : w === 4 ? '#1c2c2a' : w === 5 ? '#5a3e26' : '#4a3426'; g.fillRect(0, 0, 16, 16);
      const r = rng(w * 7 + v * 3 + 1);
      for (let k = 0; k < 4; k++) {
        const x = (k % 2) * 8 + r() * 2, y = (k >> 1) * 8 + r() * 2;
        rr(g, x + 0.3, y + 0.3, 7.2, 7.2, 2.6); path(g, lin(g, 0, y, 0, y + 8, [[0, P.rock[0]], [1, P.rock[1]]]), OUT, 0.6);
      }
      if (w === 3 && v % 2) { poly(g, [[10, 10], [11.2, 5.4], [12.6, 10]]); path(g, '#5fd0e8', OUT, 0.5); }
      if (w === 4) { ell(g, 4 + (v % 4) * 2.5, 12, 0.7); path(g, '#8affd0', null); }
      if (w === 5) { g.beginPath(); g.moveTo(0, 6 + v); g.bezierCurveTo(5, 2, 10, 12, 16, 7); g.strokeStyle = '#7a4e2c'; g.lineWidth = 1.4; g.stroke(); }
    }));
  }
  // ---------- kırılabilir engel: gevşek toprak / kaya yığını ----------
  function crate(stage = 0, w = 1) {
    return memo(`crate${w}_${stage}`, () => mk(1, 1, (g) => {
      const P = WORLD[w];
      const sh = 1 - stage * 0.12;
      g.save(); g.translate(8, 9); g.scale(sh, sh); g.translate(-8, -9);
      // gevşek toprak bloğu: yuvarlak köşeli, içinde taşlar
      const mid = P.crate[0], dark = P.crate[1];
      rr(g, 1, 1.6, 14, 13.6, 3.2); path(g, lin(g, 0, 1.6, 0, 15.2, [[0, mid], [1, dark]]), OUT, 0.8);
      rr(g, 1.6, 2.2, 12.8, 2.6, 1.6); path(g, 'rgba(255,255,255,.16)', null);
      const r2 = rng(w * 13 + 3);
      for (let k = 0; k < 5; k++) { const x = 3.4 + r2() * 9.2, y = 6.4 + r2() * 6.6, rs = 0.7 + r2() * 0.8; ell(g, x, y, rs * 1.25, rs); path(g, P.rock[0], OUT, 0.4); }
      for (let k = 0; k < 7; k++) { ell(g, 2.6 + r2() * 10.8, 5.4 + r2() * 8.4, 0.35); path(g, 'rgba(0,0,0,.25)', null); }
      if (w === 3) { poly(g, [[9.6, 3.4], [10.8, -0.2], [12.2, 3.4]]); path(g, '#8fe8ff', OUT, 0.5); }
      if (w === 4) { rr(g, 11, 2, 1.2, 2.4, 0.4); path(g, '#f4ead4', OUT, 0.4); g.beginPath(); g.ellipse(11.6, 2.4, 2.2, 1.6, 0, Math.PI, Math.PI * 2); g.closePath(); path(g, '#ff7a5a', OUT, 0.5); }
      if (w === 5) { g.beginPath(); g.moveTo(5, 2); g.lineTo(4.4, 0.2); g.moveTo(6, 1.8); g.lineTo(6.6, -0.2); g.moveTo(10.4, 2); g.lineTo(11.2, 0.4); g.strokeStyle = '#5aa83a'; g.lineWidth = 0.8; g.stroke(); }
      if (stage > 0) { g.beginPath(); g.moveTo(4, 2); g.lineTo(6.6, 6.4); g.lineTo(5.4, 10.6); g.moveTo(12, 2.4); g.lineTo(9.8, 7.4); g.lineTo(12.4, 12.6); g.strokeStyle = OUT; g.lineWidth = 0.8; g.stroke(); }
      g.restore();
      if (stage > 1) for (const [x, y] of [[2, 3], [14, 4], [3, 14], [13, 14.5]]) { ell(g, x, y, 0.8); path(g, P.crate[1], OUT, 0.4); }
    }));
  }

  // ---------- dinamit ----------
  function bomb(frame) {
    return memo('bomb' + frame, () => mk(1, 1, (g) => {
      const s = [1, 1.08, 0.96][frame % 3];
      ell(g, 8, 15, 5, 1); path(g, 'rgba(0,0,0,.3)', null);
      g.save(); g.translate(8, 14.6); g.scale(s, s); g.translate(-8, -14.6);
      for (const [x, top] of [[4, 6.4], [10.2, 6.4], [7.1, 5.2]]) {
        rr(g, x - 1.8 + 0.0, top, 3.6, 14.6 - top, 1.4); path(g, lin(g, x - 1.8, 0, x + 1.8, 0, [[0, '#ff6a4a'], [0.5, '#e0322a'], [1, '#a81e18']]));
        ell(g, x, top + 0.4, 1.8, 0.6); path(g, '#f6dcb4', OUT, 0.5);
      }
      rr(g, 1.8, 10, 12.4, 2, 0.8); path(g, '#f0dca0', OUT, 0.6);
      g.beginPath(); g.moveTo(7.1, 5.2); g.quadraticCurveTo(7.2, 2.4, 10, 2.2); g.strokeStyle = '#4a3020'; g.lineWidth = 0.8; g.stroke();
      g.restore();
      const sp = [1.6, 2.2, 1.3][frame % 3];
      ell(g, 10.4, 2, sp * 1.4); path(g, 'rgba(255,190,60,.35)', null);
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + frame; g.beginPath(); g.moveTo(10.4, 2); g.lineTo(10.4 + Math.cos(a) * sp * 1.6, 2 + Math.sin(a) * sp * 1.6); g.strokeStyle = '#ffd84a'; g.lineWidth = 0.5; g.stroke(); }
      ell(g, 10.4, 2, sp * 0.6); path(g, '#fffbe0', null);
    }));
  }

  // ---------- alev (patlama) ----------
  // mask: 1 sol, 2 sağ, 4 yukarı, 8 aşağı, 16 merkez; phase 0 (taze) .. 2 (sönüyor)
  function flame(mask, phase) {
    return memo(`fl${mask}_${phase}`, () => mk(1, 1, (g) => {
      const k = [1, 0.8, 0.55][phase];
      const layers = [['#ff5a1e', 6.4 * k], ['#ffb02e', 4.4 * k], ['#fff6c8', 2.2 * k]];
      for (const [col, hw] of layers) {
        g.fillStyle = col;
        if (mask & 1) { rr(g, -1, 8 - hw, 9, hw * 2, hw); g.fill(); }
        if (mask & 2) { rr(g, 8, 8 - hw, 9, hw * 2, hw); g.fill(); }
        if (mask & 4) { rr(g, 8 - hw, -1, hw * 2, 9, hw); g.fill(); }
        if (mask & 8) { rr(g, 8 - hw, 8, hw * 2, 9, hw); g.fill(); }
        ell(g, 8, 8, hw + (mask & 16 ? 1.4 * k : 0)); g.fill();
      }
      if (mask & 16 && phase === 0) for (let a = 0; a < 6.28; a += 1.05) { ell(g, 8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, 1.1); path(g, '#ffd84a', null); }
    }));
  }

  // ---------- ödüller ----------
  function item(kind, blink) {
    return memo(`it${kind}${blink}`, () => mk(1, 1, (g) => {
      rr(g, 1.4, 1.4, 13.2, 13.2, 2.4); path(g, blink ? '#ffc04a' : '#e09a2a', OUT, 0.9);
      rr(g, 2.6, 2.6, 10.8, 10.8, 1.8); path(g, lin(g, 0, 2, 0, 14, [[0, '#3a3a3e'], [1, '#222226']]), null);
      if (kind === 'bomb') {
        for (const x of [6.2, 9.8]) { rr(g, x - 1.5, 5.6, 3, 7, 1.2); path(g, '#e0322a', OUT, 0.5); }
        rr(g, 4.4, 9, 7.2, 1.3, 0.6); path(g, '#f0dca0', null);
        g.beginPath(); g.moveTo(8, 5.6); g.quadraticCurveTo(8.4, 4, 10, 3.8); g.strokeStyle = '#ffd84a'; g.lineWidth = 0.6; g.stroke();
        g.fillStyle = '#fff'; g.font = 'bold 4px sans-serif'; g.fillText('+', 10.4, 6.6);
      } else if (kind === 'fire') {
        g.beginPath(); g.moveTo(8, 3.6); g.bezierCurveTo(12.6, 7.4, 12, 12.8, 8, 12.8); g.bezierCurveTo(4, 12.8, 3.4, 8.6, 6.2, 6.2); g.bezierCurveTo(6.2, 8, 7.4, 8.4, 7.4, 8.4); g.bezierCurveTo(7, 6, 8, 3.6, 8, 3.6); path(g, '#ff6a2a', OUT, 0.5);
        ell(g, 8, 10.8, 1.8, 1.6); path(g, '#ffe27a', null);
      } else if (kind === 'speed') {
        g.beginPath(); g.moveTo(6, 4.4); g.lineTo(9.4, 4.4); g.lineTo(9.6, 9.4); g.lineTo(12.6, 10.6); g.lineTo(12.6, 12.4); g.lineTo(5.6, 12.4); g.closePath(); path(g, '#c87a3a', OUT, 0.5);
        rr(g, 5.6, 11.4, 7, 1, 0.4); path(g, '#5a3020', null);
        for (const y of [6, 8.4, 10.6]) { g.beginPath(); g.moveTo(3, y); g.lineTo(4.8, y); g.strokeStyle = '#fff'; g.lineWidth = 0.6; g.stroke(); }
      } else if (kind === 'helmet') {
        g.beginPath(); g.moveTo(4, 10.2); g.quadraticCurveTo(4.2, 4.6, 8, 4.4); g.quadraticCurveTo(11.8, 4.6, 12, 10.2); g.closePath(); path(g, '#ffc93c', OUT, 0.5);
        rr(g, 3.2, 9.6, 9.6, 1.6, 0.8); path(g, '#d99a1c', OUT, 0.5);
        ell(g, 8, 7, 1.2); path(g, '#fffbe0', OUT, 0.4);
      }
    }));
  }

  // ---------- çıkış: yukarı merdiven ----------
  function door(open, blink) {
    return memo(`door${open}${blink}`, () => mk(1, 1, (g) => {
      ell(g, 8, 8.4, 6.8, 6.4); path(g, open ? rad(g, 8, 8, 0, 7, [[0, blink ? '#fffbd0' : '#ffe9a0'], [1, '#e8a830']]) : '#1c1418', OUT, 0.8);
      for (const x of [5.4, 10.6]) { g.beginPath(); g.moveTo(x, 2.6); g.lineTo(x, 14.4); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = '#b07a44'; g.lineWidth = 0.9; g.stroke(); }
      for (let y = 4; y <= 13; y += 2.6) { g.beginPath(); g.moveTo(5.4, y); g.lineTo(10.6, y); g.strokeStyle = OUT; g.lineWidth = 1.3; g.stroke(); g.strokeStyle = '#c88e54'; g.lineWidth = 0.7; g.stroke(); }
      if (open) { g.beginPath(); g.moveTo(8, -0.4); g.lineTo(6.8, 1.8); g.lineTo(9.2, 1.8); g.closePath(); path(g, '#5ae07a', OUT, 0.5); }
      else { rr(g, 2.6, 6.8, 10.8, 3, 1); path(g, '#8a5a34', OUT, 0.6); ell(g, 8, 8.3, 0.7); path(g, '#d8c070', null); }
    }));
  }

  // ---------- düşmanlar ----------
  function enemy(kind, frame) {
    return memo(`en${kind}${frame}`, () => mk(1, 1, (g) => {
      const f = frame % 2;
      ell(g, 8, 15, 4.4, 0.9); path(g, 'rgba(0,0,0,.25)', null);
      if (kind === 'bocek') {          // balçık
        const sq = f ? 0.6 : 0;
        g.beginPath(); g.moveTo(2, 14.4); g.quadraticCurveTo(1.6 + sq, 4 + sq, 8, 3.6 + sq); g.quadraticCurveTo(14.4 - sq, 4 + sq, 14, 14.4); g.quadraticCurveTo(8, 15.6, 2, 14.4);
        path(g, lin(g, 0, 4, 0, 15, [[0, '#6fc04a'], [1, '#2e7a2a']]));
        ell(g, 5.4, 6.6, 1.2, 0.6, -0.5); path(g, 'rgba(255,255,255,.3)', null);
        eye(g, 6, 9 + sq * 0.5, 1.5, 0, 0.3); eye(g, 10.2, 9 + sq * 0.5, 1.5, 0, 0.3);
        rr(g, 5.8, 11, 4.6, 1.6, 0.6); path(g, '#1a120e', OUT, 0.5); for (const x of [6.8, 8.1, 9.4]) { rr(g, x - 0.4, 11, 0.8, 0.8, 0.2); path(g, '#f4efe6', null); }
      } else if (kind === 'toz') {     // yuvarlanan taş, kızgın kaşlı
        g.save(); g.translate(8, 9.6); g.rotate(f ? 0.25 : -0.1);
        g.beginPath(); for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI * 2, r = 5.6 + (k % 2) * 0.5; k ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
        path(g, lin(g, 0, -6, 0, 6, [[0, '#b8b0a6'], [1, '#7a726a']]));
        ell(g, -2.4, -2.6, 1.4, 0.7, -0.5); path(g, 'rgba(255,255,255,.35)', null);
        g.restore();
        eye(g, 6.2, 9.4, 1.2, 0.2, 0.1, 0.45); eye(g, 9.8, 9.4, 1.2, -0.2, 0.1, 0.45);
        g.beginPath(); g.moveTo(4.8, 7.4); g.lineTo(7, 8.2); g.moveTo(11.2, 7.4); g.lineTo(9, 8.2); g.strokeStyle = OUT; g.lineWidth = 0.9; g.stroke();
      } else if (kind === 'kostebek') { // köstebek, minik gözlüklü
        ell(g, 8, 10, 6, 5); path(g, lin(g, 0, 5, 0, 15, [[0, '#8a6448'], [1, '#5e4030']]));
        ell(g, 8, 12, 3.6, 2.4); path(g, '#c49a72', null);
        for (const x of [3, 13]) { ell(g, x, 12 - f * 0.6, 1.6, 1.1); path(g, '#d8c0a0', OUT, 0.5); }
        eye(g, 6.2, 8.2, 1.2, 0, 0.2, 0.5); eye(g, 9.8, 8.2, 1.2, 0, 0.2, 0.5);
        ell(g, 8, 10.4, 1.3, 1); path(g, '#2a1a16', OUT, 0.5);
        g.beginPath(); g.moveTo(6.6, 12.2); g.lineTo(9.4, 12.2); g.strokeStyle = OUT; g.lineWidth = 0.7; g.stroke();
      } else if (kind === 'yengec') {  // mağara yengeci
        for (const s of [-1, 1]) for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(8 + s * 4, 11 + k); g.lineTo(8 + s * (6.4 + (f ? 0.6 : 0)), 12.6 + k * 0.9); g.strokeStyle = '#b8402a'; g.lineWidth = 0.7; g.stroke(); }
        ell(g, 8, 10.6, 5.2, 3.6); path(g, lin(g, 0, 7, 0, 14, [[0, '#ff8a5a'], [1, '#d8482a']]));
        for (const s of [-1, 1]) { ell(g, 8 + s * 5.6, 6 + (f ? s : -s) * 0.6, 2, 1.6, s * 0.4); path(g, '#ff7a4a'); g.beginPath(); g.moveTo(8 + s * 5.6, 5.6); g.lineTo(8 + s * 6.8, 6.4); g.strokeStyle = OUT; g.lineWidth = 0.5; g.stroke(); }
        for (const x of [6.4, 9.6]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, 5.6); g.strokeStyle = OUT; g.lineWidth = 0.6; g.stroke(); eye(g, x, 5, 1.1, 0, 0.2, 0.5); }
        g.beginPath(); g.moveTo(6.8, 11.4); g.lineTo(9.2, 11.4); g.strokeStyle = OUT; g.lineWidth = 0.7; g.stroke();
      } else if (kind === 'marti') {   // mağara hayaleti (duvarlardan geçer)
        const w0 = f ? 0.7 : -0.7;
        g.beginPath(); g.moveTo(2.4, 14); g.lineTo(2.4, 8); g.quadraticCurveTo(2.4, 2.2, 8, 2.2); g.quadraticCurveTo(13.6, 2.2, 13.6, 8); g.lineTo(13.6, 14);
        for (let k = 0; k < 4; k++) { const x = 13.6 - k * 2.8; g.quadraticCurveTo(x - 0.7, 12.4 + (k % 2 ? w0 : -w0), x - 1.4, 14); g.quadraticCurveTo(x - 2.1, 15.2, x - 2.8, 14); }
        path(g, 'rgba(214,222,226,.9)', '#2a3238', 0.8);
        eye(g, 6.2, 7.6, 1.3, f ? -0.4 : 0.4, 0); eye(g, 9.8, 7.6, 1.3, f ? -0.4 : 0.4, 0);
        ell(g, 8, 11, 1.4, 1.8); path(g, '#1a1418', null);
      } else if (kind === 'yarasa') {  // yarasa
        const up = f ? -2.4 : 1.2;
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(8 + s * 2.6, 8); g.quadraticCurveTo(8 + s * 6, 3 + up, 8 + s * 7.6, 6 + up); g.quadraticCurveTo(8 + s * 6.4, 8.6, 8 + s * 5.6, 10 + up * 0.3); g.quadraticCurveTo(8 + s * 4.4, 9, 8 + s * 2.6, 10.6); g.closePath(); path(g, '#3e3430'); }
        ell(g, 8, 9, 3.2, 3.4); path(g, '#5a4a42');
        for (const s of [-1, 1]) { poly(g, [[8 + s * 1.2, 6.2], [8 + s * 2.4, 3.6], [8 + s * 2.8, 6.6]]); path(g, '#5a4a42', OUT, 0.5); }
        for (const x of [6.8, 9.2]) { ell(g, x, 8.6, 0.8); path(g, '#ff3a1e', OUT, 0.4); }
        poly(g, [[7.4, 10.8], [7.8, 11.8], [8.1, 10.8]]); path(g, '#fff', null); poly(g, [[8.3, 10.8], [8.6, 11.8], [8.9, 10.8]]); path(g, '#fff', null);
      } else if (kind === 'robot') {   // mantar adam (inatla kovalar)
        for (const s of [-1, 1]) { rr(g, 8 + s * 1.8 - 0.9, 12.4 - (f && s > 0 ? 0.6 : 0) - (!f && s < 0 ? 0.6 : 0), 1.8, 2.4, 0.8); path(g, '#5a3a2a'); }
        rr(g, 5.2, 8, 5.6, 5.2, 2); path(g, '#f4ead4');
        eye(g, 6.8, 10.2, 0.9, 0, 0.2, 0.3); eye(g, 9.2, 10.2, 0.9, 0, 0.2, 0.3);
        g.beginPath(); g.moveTo(1.6, 8.6); g.quadraticCurveTo(2.4, 1.8, 8, 1.8); g.quadraticCurveTo(13.6, 1.8, 14.4, 8.6); g.quadraticCurveTo(8, 10, 1.6, 8.6); path(g, lin(g, 0, 2, 0, 9, [[0, '#ff6a5a'], [1, '#c8382c']]));
        for (const [x, y, s] of [[5, 5, 1.1], [10.6, 4.2, 1.3], [8, 7.2, 0.7], [12.6, 7, 0.7]]) { ell(g, x, y, s); path(g, '#fff4e8', null); }
      } else if (kind === 'kivilcim') { // ateş böceği (çok hızlı)
        ell(g, 8, 10.4, 5.4 + f, 5.4 + f); path(g, rad(g, 8, 10.4, 0, 6, [[0, 'rgba(255,240,120,.7)'], [1, 'rgba(255,200,60,0)']]), null);
        for (const s of [-1, 1]) { ell(g, 8 + s * 2.8, 5.4, 2.4, f ? 1.2 : 2, s * (f ? 0.6 : 0.2)); path(g, 'rgba(200,210,210,.8)', '#2a3238', 0.5); }
        ell(g, 8, 11, 3, 3.2); path(g, rad(g, 8, 11.6, 0, 3, [[0, '#fffbe0'], [1, '#ffd23a']]));
        ell(g, 8, 6.8, 2.6, 2.4); path(g, '#2a2420');
        eye(g, 7, 6.6, 0.9, 0.2, 0); eye(g, 9.2, 6.6, 0.9, 0.2, 0);
        g.beginPath(); g.moveTo(7, 4.6); g.quadraticCurveTo(6, 2.4, 5, 2.6); g.moveTo(9, 4.6); g.quadraticCurveTo(10, 2.4, 11, 2.6); g.strokeStyle = OUT; g.lineWidth = 0.5; g.stroke();
      }
    }));
  }
  const enemyFlash = (kind, frame) => memo(`enf${kind}${frame}`, () => silhouette(enemy(kind, frame)));

  // ---------- patronlar (2×2 kare) ----------
  function boss(kind, frame) {
    return memo(`boss${kind}${frame}`, () => mk(2, 2, (g) => {
      const f = frame % 2;
      ell(g, 16, 30, 11, 2); path(g, 'rgba(0,0,0,.3)', null);
      if (kind === 'kepce') {          // Koca Köstebek (hücum eder), baretli
        ell(g, 16, 19, 12.5, 11); path(g, lin(g, 0, 8, 0, 30, [[0, '#8a6448'], [1, '#5a3c2c']]), OUT, 1.1);
        ell(g, 16, 23, 7.6, 5.4); path(g, '#c49a72', null);
        for (const s of [-1, 1]) { ell(g, 16 + s * 11.6, 23 - f * s, 3.4, 2.4, s * 0.3); path(g, '#d8c0a0', OUT, 0.8); for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(16 + s * 13.6, 22 + k * 1.4 - f * s); g.lineTo(16 + s * 15.4, 22.4 + k * 1.6 - f * s); g.strokeStyle = '#fff'; g.lineWidth = 0.7; g.stroke(); } }
        eye(g, 12, 15, 2.2, 0.2, 0.2, 0.6); eye(g, 20, 15, 2.2, -0.2, 0.2, 0.6);
        ell(g, 16, 19, 2.6, 2); path(g, '#2a1a16', OUT, 0.8);
        g.beginPath(); g.moveTo(12.6, 23.4); g.lineTo(19.4, 23); g.strokeStyle = OUT; g.lineWidth = 1.2; g.stroke();
        g.beginPath(); g.moveTo(5.6, 10.6); g.quadraticCurveTo(6, 2.4, 16, 2.4); g.quadraticCurveTo(26, 2.4, 26.4, 10.6); g.closePath(); path(g, lin(g, 0, 2, 0, 11, [[0, '#ffc93c'], [1, '#d99a1c']]), OUT, 1);
        rr(g, 4, 9.6, 24, 2.6, 1.3); path(g, '#d99a1c', OUT, 0.9);
      } else if (kind === 'yengec') {  // Yengeç Ana
        for (const s of [-1, 1]) for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(16 + s * 8, 20 + k * 2.4); g.lineTo(16 + s * (13.6 + f), 24 + k * 2); g.strokeStyle = '#b8402a'; g.lineWidth = 1.3; g.stroke(); }
        ell(g, 16, 20, 11, 7.6); path(g, lin(g, 0, 12, 0, 28, [[0, '#ff8a5a'], [1, '#c8402a']]), OUT, 1.1);
        ell(g, 11.6, 16.6, 3.4, 1.6, -0.3); path(g, 'rgba(255,255,255,.3)', null);
        for (const s of [-1, 1]) { const y = 8 + (f ? s : -s) * 1.4; ell(g, 16 + s * 11, y, 4.4, 3.4, s * 0.5); path(g, '#ff7a4a', OUT, 1); poly(g, [[16 + s * 12, y - 0.6], [16 + s * 15.6, y - 2.4], [16 + s * 14.6, y + 0.8]]); path(g, '#2b1e1c', null); }
        for (const x of [12.6, 19.4]) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x, 9.4); g.strokeStyle = OUT; g.lineWidth = 1; g.stroke(); eye(g, x, 8.4, 2.2, 0, 0.3); }
        g.beginPath(); g.moveTo(12, 21); g.lineTo(20, 21.6); g.strokeStyle = OUT; g.lineWidth = 1.2; g.stroke();
      } else if (kind === 'matkap') {  // Dev Solucan (sandıkları delip geçer)
        const seg = [[8, 24], [12, 20.6], [17, 19.4], [22, 17.6]];
        seg.forEach(([x, y], k) => { ell(g, x, y + (k % 2 ? f : -f) * 0.8, 5.4 - k * 0.2, 5 - k * 0.2); path(g, k % 2 ? '#a8784e' : '#96683f', OUT, 1); });
        ell(g, 22.4, 11.6 + f * 0.6, 7.4, 7); path(g, lin(g, 0, 5, 0, 19, [[0, '#b88a5a'], [1, '#8a5e38']]), OUT, 1.1);
        eye(g, 19.6, 10.4, 2, 0.4, 0); eye(g, 25, 10.4, 2, 0.4, 0);
        rr(g, 19.4, 13.6, 6.4, 2.6, 1); path(g, '#1a120e', OUT, 0.8); for (let k = 0; k < 4; k++) { poly(g, [[20 + k * 1.5, 13.6], [20.7 + k * 1.5, 15], [21.4 + k * 1.5, 13.6]]); path(g, '#f4efe6', null); }
        g.beginPath(); g.moveTo(16.6, 7.4); g.quadraticCurveTo(17, 2.6, 22.4, 2.4); g.quadraticCurveTo(28, 2.6, 28.4, 7.4); g.closePath(); path(g, '#ffc93c', OUT, 0.9);
        ell(g, 22.4, 4.8, 1.4); path(g, '#fffbe0', OUT, 0.6);
      } else if (kind === 'pres') {    // Zıp Zıp Mantar (yere vurur)
        const sq = f ? 1.6 : 0;
        rr(g, 10.4, 14 + sq, 11.2, 14 - sq, 4); path(g, '#f4ead4', OUT, 1.1);
        eye(g, 13.4, 19 + sq, 1.9, 0, 0.3, 0.4); eye(g, 18.6, 19 + sq, 1.9, 0, 0.3, 0.4);
        g.beginPath(); g.moveTo(13, 24 + sq); g.quadraticCurveTo(16, 22.4 + sq, 19, 24 + sq); g.strokeStyle = OUT; g.lineWidth = 1; g.stroke();
        g.beginPath(); g.moveTo(1, 15 + sq); g.quadraticCurveTo(2, 1.6 + sq, 16, 1.4 + sq); g.quadraticCurveTo(30, 1.6 + sq, 31, 15 + sq); g.quadraticCurveTo(16, 18.4 + sq, 1, 15 + sq); path(g, lin(g, 0, 2, 0, 16, [[0, '#e0782a'], [1, '#9a4416']]), OUT, 1.1);
        for (const [x, y, s] of [[8, 8, 2.2], [20, 6, 2.6], [15, 12, 1.4], [25.6, 11.4, 1.4], [5, 12.6, 1.1]]) { ell(g, x, y + sq, s); path(g, '#fff4e8', null); }
      } else {                         // Taş Bekçi (son patron)
        for (const s of [-1, 1]) { rr(g, 16 + s * 6 - 3.2, 22, 6.4, 8, 2); path(g, '#7a7268', OUT, 1); }
        rr(g, 5, 8, 22, 16, 6); path(g, lin(g, 0, 8, 0, 24, [[0, '#b8b0a6'], [1, '#7a726a']]), OUT, 1.2);
        for (const s of [-1, 1]) { ell(g, 16 + s * 13, 15 + (f ? s : -s) * 1.6, 3.6, 4.4); path(g, '#9a9288', OUT, 1); }
        ell(g, 10, 11, 2.8, 1.4, -0.4); path(g, 'rgba(255,255,255,.3)', null);
        eye(g, 12.4, 15, 2.2, 0, 0.2, 0.5); eye(g, 19.6, 15, 2.2, 0, 0.2, 0.5);
        g.beginPath(); g.moveTo(9.6, 11.4); g.lineTo(14, 13); g.moveTo(22.4, 11.4); g.lineTo(18, 13); g.strokeStyle = OUT; g.lineWidth = 1.4; g.stroke();
        g.beginPath(); g.moveTo(12, 20.6); g.quadraticCurveTo(16, 18.6, 20, 20.6); g.strokeStyle = OUT; g.lineWidth = 1.1; g.stroke();
        for (const [x, y] of [[8, 4.6], [16, 3.6], [24, 4.6]]) { g.beginPath(); g.moveTo(x, 8.4); g.quadraticCurveTo(x - 1, y, x + 0.6, y - 1.6); g.strokeStyle = '#5aa83a'; g.lineWidth = 1.2; g.stroke(); }
      }
    }));
  }
  const bossFlash = (kind, frame) => memo(`bossf${kind}${frame}`, () => silhouette(boss(kind, frame)));

  // Dünya arka plan rengi (arena dışı, menüler)
  const SKY = { 1: '#241812', 2: '#0c1a26', 3: '#12161c', 4: '#0c1a16', 5: '#2e2014' };

  window.BUS = { setSize, size: () => PX, PLAYER_COLORS, SKY, player, playerFlash, helmetIcon, floor, floorShadow, pillar, extra, border, crate, bomb, flame, item, door, enemy, enemyFlash, boss, bossFlash };
})();
