// Görünüm denemesi: KLASİK DÜZ
// Bomberman'in sadeliğine yakın: düz renkler, degrade ve parıltı yok, ince çizgi,
// yeşil-gri sakin zemin, gri beton bloklar, tuğla kırılabilir engeller, yuvarlak siyah bomba.
// Şimdilik yalnız 1-1 bölümünde kullanılır.
(function () {
  'use strict';
  const S = window.BUS, cache = new Map();
  const memo = (k, fn) => { const key = S.size() + ':' + k; if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };
  function mk(w, h, fn) {
    const px = S.size(), c = document.createElement('canvas');
    c.width = Math.round(px * w); c.height = Math.round(px * h);
    const g = c.getContext('2d'); g.scale(px / 16, px / 16); g.lineJoin = 'round'; g.lineCap = 'round'; fn(g); return c;
  }
  const LINE = '#2a2a26';
  const ell = (g, x, y, rx, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  const fill = (g, c, line = LINE, lw = 0.5) => { g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
  const silhouette = (src) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 0, c.width, c.height); return c; };

  const FLOOR = '#5f7d4c', BLOCK = '#9c9c94', BLOCK_HI = '#bcbcb4', BLOCK_LO = '#74746c';
  function block(g) {
    g.fillStyle = BLOCK; g.fillRect(0, 0, 16, 16);
    g.fillStyle = BLOCK_HI; g.fillRect(0, 0, 16, 1.5); g.fillRect(0, 0, 1.5, 16);
    g.fillStyle = BLOCK_LO; g.fillRect(0, 14.5, 16, 1.5); g.fillRect(14.5, 0, 1.5, 16);
  }
  const ALT = {
    bg: '#1c201a',
    floor: (v) => memo('floor' + v, () => mk(1, 1, (g) => { g.fillStyle = v ? '#5c7a49' : FLOOR; g.fillRect(0, 0, 16, 16); })),
    floorShadow: () => memo('fs', () => mk(1, 1, (g) => { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 16, 3); })),
    pillar: () => memo('pillar', () => mk(1, 1, block)),
    border: () => memo('border', () => mk(1, 1, block)),
    extra: () => memo('extra', () => mk(1, 1, block)),
    crate: (stage) => memo('crate' + stage, () => mk(1, 1, (g) => {
      g.fillStyle = ['#b0603a', '#9a5434', '#7e462c'][stage]; g.fillRect(0, 0, 16, 16);
      g.fillStyle = '#d8c8b0';
      for (const y of [0, 5.3, 10.6]) g.fillRect(0, y, 16, 0.8);
      for (const [y, xs] of [[0, [7.6]], [5.3, [3.6, 11.6]], [10.6, [7.6]]]) for (const x of xs) g.fillRect(x, y, 0.8, 5.3);
    })),
    bomb: (f) => memo('bomb' + f, () => mk(1, 1, (g) => {
      const r = [5.2, 5.6, 5][f % 3];
      ell(g, 8, 9.4, r); fill(g, '#2a2a30', LINE, 0.6);
      ell(g, 6.4, 7.6, 1.2); fill(g, '#55555e', null);
      rr(g, 7, 2.6, 2, 2.2, 0.5); fill(g, '#55555e', LINE, 0.5);
      g.beginPath(); g.moveTo(8, 2.6); g.quadraticCurveTo(9, 1, 10.6, 1.4); g.strokeStyle = '#8a6a4a'; g.lineWidth = 0.6; g.stroke();
      ell(g, 10.8, 1.4, 0.9); fill(g, '#f0a030', null);
    })),
    flame: (mask, ph) => memo(`fl${mask}${ph}`, () => mk(1, 1, (g) => {
      const k = [1, 0.85, 0.65][ph];
      for (const [col, hw] of [['#e8742a', 5.6 * k], ['#f6c85a', 3 * k]]) {
        g.fillStyle = col;
        if (mask & 1) g.fillRect(0, 8 - hw, 8, hw * 2);
        if (mask & 2) g.fillRect(8, 8 - hw, 8, hw * 2);
        if (mask & 4) g.fillRect(8 - hw, 0, hw * 2, 8);
        if (mask & 8) g.fillRect(8 - hw, 8, hw * 2, 8);
        ell(g, 8, 8, hw); g.fill();
      }
    })),
    item: (kind) => memo('it' + kind, () => mk(1, 1, (g) => {
      rr(g, 1.5, 1.5, 13, 13, 1.5); fill(g, '#e8e2d2', LINE, 0.6);
      if (kind === 'bomb') { ell(g, 8, 9, 3.4); fill(g, '#2a2a30', null); rr(g, 7.2, 4.4, 1.6, 1.6, 0.3); fill(g, '#2a2a30', null); }
      else if (kind === 'fire') { g.beginPath(); g.moveTo(8, 3.6); g.quadraticCurveTo(12, 8, 10.6, 11); g.quadraticCurveTo(8, 13.6, 5.4, 11); g.quadraticCurveTo(4, 8, 8, 3.6); fill(g, '#e8742a', null); }
      else if (kind === 'speed') { g.fillStyle = '#4a6ab0'; g.fillRect(5.4, 4, 3.4, 6); g.fillRect(5.4, 9.4, 6.4, 3); }
      else { g.beginPath(); g.moveTo(4, 10); g.quadraticCurveTo(4, 4.6, 8, 4.6); g.quadraticCurveTo(12, 4.6, 12, 10); g.closePath(); fill(g, '#e8b030', null); g.fillStyle = '#b8862a'; g.fillRect(3, 9.6, 10, 1.6); }
    })),
    door: (open) => memo('door' + open, () => mk(1, 1, (g) => {
      g.fillStyle = FLOOR; g.fillRect(0, 0, 16, 16);
      rr(g, 2, 2, 12, 12, 1); fill(g, open ? '#3a3a3e' : '#56565c', LINE, 0.6);
      g.fillStyle = open ? '#d8c070' : '#8a8a90';
      for (const x of [5, 10.2]) g.fillRect(x, 3, 0.9, 10);
      for (let y = 4.4; y < 13; y += 2.6) g.fillRect(5, y, 6.1, 0.8);
    })),
    player: (i, dir, frame) => memo(`p${i}${dir}${frame}`, () => mk(1, 1, (g) => {
      const col = S.PLAYER_COLORS[i].H, step = frame === 1 ? 0.6 : frame === 2 ? -0.6 : 0;
      ell(g, 5.8 + step, 14.4, 1.7, 1.1); fill(g, '#3a3030', null); ell(g, 10.2 - step, 14.4, 1.7, 1.1); fill(g, '#3a3030', null);
      rr(g, 4.2, 8.6, 7.6, 5.4, 2.4); fill(g, '#4a6ab0');
      ell(g, 8, 6.4, 4, 3.6); fill(g, dir === 'up' ? '#6a4a34' : '#eec4a0');
      if (dir !== 'up') {
        const o = dir === 'left' ? -1.2 : dir === 'right' ? 1.2 : 0;
        g.fillStyle = LINE; g.fillRect(6.2 + o, 6.2, 0.9, 1.4); g.fillRect(8.9 + o, 6.2, 0.9, 1.4);
        g.fillRect(6.6 + o, 8.4, 2.8, 0.6);
      }
      g.beginPath(); g.moveTo(3.6, 5.4); g.quadraticCurveTo(3.8, 1.4, 8, 1.4); g.quadraticCurveTo(12.2, 1.4, 12.4, 5.4); g.closePath(); fill(g, col);
      g.fillStyle = col; g.fillRect(3, 4.8, 10, 1.2);
    })),
    enemy: (kind, frame) => memo(`en${kind}${frame}`, () => mk(1, 1, (g) => {
      const col = { bocek: '#7aa852', toz: '#a09a90', kostebek: '#8a6a50' }[kind] || '#c87a3a';
      const sq = frame % 2 ? 0.5 : 0;
      ell(g, 8, 9.4 + sq * 0.5, 5.6 + sq * 0.4, 5 - sq * 0.5); fill(g, col);
      g.fillStyle = LINE; ell(g, 6.3, 8.6, 0.8, 1); g.fill(); ell(g, 9.7, 8.6, 0.8, 1); g.fill();
    })),
  };
  ALT.playerFlash = (i, d, f) => memo(`pf${i}${d}${f}`, () => silhouette(ALT.player(i, d, f)));
  ALT.enemyFlash = (k, f) => memo(`ef${k}${f}`, () => silhouette(ALT.enemy(k, f)));

  // ---------- ayrıntılı figürler (sakin, düz gölgeli "cel" çizim) ----------
  // Degrade ve parıltı yok; her renk bir ana ton + bir gölge tonu + küçük ışık.
  // LINE: konturun rengi (stile göre değişir).
  function figures(LINE) {
    const P = (g) => ({
      e(x, y, rx, ry = rx, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return this; },
      r(x, y, w, h, rad) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h); return this; },
      f(c, lw = 0.55) { g.fillStyle = c; g.fill(); if (lw) { g.strokeStyle = LINE; g.lineWidth = lw; g.stroke(); } return this; },
      s(c, lw) { g.strokeStyle = c; g.lineWidth = lw; g.stroke(); return this; },
      clip(fn) { g.save(); g.clip(); fn(); g.restore(); return this; },
    });
    function mkF(w, h, fn) {
      const px = S.size(), c = document.createElement('canvas');
      c.width = Math.round(px * w); c.height = Math.round(px * h);
      const g = c.getContext('2d'); g.scale(px / 16, px / 16); g.lineJoin = 'round'; g.lineCap = 'round'; fn(g, P(g)); return c;
    }
    const sil = (src) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, 0, c.width, c.height); return c; };
    const shade = (g, d, fn, col = 'rgba(0,0,0,.16)') => { d.clip(() => { g.fillStyle = col; fn(); }); };
    const SKIN = '#e6bc98', SKIN_D = '#c99a78', BOOT = '#4e3a30', GLOVE = '#d8c8a8';

    // Madenci: baret + lamba, bıyık, askılı tulum, eldiven, bot.
    function player(i, dir, frame) {
      return memo(`fp${i}${dir}${frame}`, () => mkF(1, 1, (g, d) => {
        const C = S.PLAYER_COLORS[i], side = dir === 'left' || dir === 'right', back = dir === 'up';
        if (dir === 'left') { g.translate(16, 0); g.scale(-1, 1); }
        const st = frame === 1 ? 1 : frame === 2 ? -1 : 0;
        d.e(8, 15.3, 4.2, 0.8).f('rgba(0,0,0,.18)', 0);
        // botlar
        if (side) { d.r(5.2 + st, 13, 3, 2, 0.9).f(BOOT); d.r(8.4 - st, 13, 3, 2, 0.9).f(BOOT); }
        else { d.r(4.6, 13 - Math.max(0, st) * 0.5, 2.9, 2.1, 0.9).f(BOOT); d.r(8.5, 13 - Math.max(0, -st) * 0.5, 2.9, 2.1, 0.9).f(BOOT); }
        // tulum
        d.r(4.2, 8.4, 7.6, 5.2, 2.2).f('#566a86');
        shade(g, d, () => g.fillRect(8, 8, 8, 8));
        if (!back) { d.r(5.6, 9.2, 4.8, 2.4, 0.6).f('#61779a', 0.45); g.fillStyle = '#d8c070'; for (const x of [6.2, 9.8]) { d.e(x, 9.2, 0.42); g.fill(); } }
        else { g.strokeStyle = '#3e4e66'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(5.4, 8.6); g.lineTo(10.6, 12.6); g.moveTo(10.6, 8.6); g.lineTo(5.4, 12.6); g.stroke(); }
        // kollar + eldiven
        const arms = side ? [[9.6, 10 + st * 0.4]] : [[3.4, 10.3 - st * 0.3], [12.6, 10.3 + st * 0.3]];
        for (const [x, y] of arms) { d.r(x - 1.2, y - 1.6, 2.4, 3.2, 1.1).f('#566a86'); d.e(x, y + 1.8, 1.15, 1).f(GLOVE); }
        // kafa
        d.e(8, 6.4, 3.9, 3.5).f(back ? '#5e4434' : SKIN);
        if (!back) shade(g, d, () => g.fillRect(side ? 4 : 9, 6, 8, 6), 'rgba(120,60,30,.12)');
        if (dir === 'down') {
          for (const x of [6.5, 9.5]) { g.fillStyle = '#2a2220'; d.e(x, 6.5, 0.55, 0.75); g.fill(); g.fillStyle = '#fff'; d.e(x - 0.18, 6.25, 0.18); g.fill(); }
          g.strokeStyle = '#5a3e30'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(5.7, 5.4); g.lineTo(7.1, 5.2); g.moveTo(8.9, 5.2); g.lineTo(10.3, 5.4); g.stroke();
          d.e(8, 7.6, 0.8, 0.65).f(SKIN_D, 0.4);
          g.beginPath(); g.moveTo(5.8, 8.7); g.quadraticCurveTo(8, 7.6, 10.2, 8.7); g.quadraticCurveTo(8, 9.6, 5.8, 8.7); d.f('#6a4634', 0.45);
        } else if (side) {
          g.fillStyle = '#2a2220'; d.e(9.8, 6.4, 0.55, 0.75); g.fill(); g.fillStyle = '#fff'; d.e(9.95, 6.15, 0.18); g.fill();
          g.strokeStyle = '#5a3e30'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(9, 5.2); g.lineTo(10.6, 5.3); g.stroke();
          d.e(11.8, 7.4, 0.8, 0.7).f(SKIN_D, 0.4);
          g.beginPath(); g.moveTo(9.6, 8.6); g.quadraticCurveTo(11.4, 7.9, 12.3, 8.7); g.quadraticCurveTo(11, 9.5, 9.6, 8.6); d.f('#6a4634', 0.45);
          d.e(5.6, 6.8, 0.8, 1).f(SKIN_D, 0.4);
        }
        // baret
        g.beginPath(); g.moveTo(3.5, 5.2); g.quadraticCurveTo(3.7, 1.3, 8, 1.2); g.quadraticCurveTo(12.3, 1.3, 12.5, 5.2); g.closePath(); d.f(C.H);
        shade(g, d, () => g.fillRect(8.6, 0, 8, 6));
        g.strokeStyle = C.h; g.lineWidth = 0.6; g.beginPath(); g.moveTo(8, 1.4); g.lineTo(8, 4.8); g.stroke();
        d.r(2.8, 4.6, 10.4, 1.4, 0.7).f(C.h);
        if (!back) { const lx = side ? 11.4 : 8; d.e(lx, 3.3, 1.2, 1.1).f('#c8ccd0', 0.45); d.e(lx, 3.3, 0.7).f('#f4e6a8', 0); }
      }));
    }
    // Balçık: damlayan jöle; Taş: kayadan yaratık; Köstebek: pençeli, sivri burunlu.
    function enemy(kind, frame) {
      return memo(`fe${kind}${frame}`, () => mkF(1, 1, (g, d) => {
        const f = frame % 2;
        d.e(8, 15.2, 4.4, 0.8).f('rgba(0,0,0,.18)', 0);
        if (kind === 'kostebek') {
          d.e(8, 10, 5.4, 4.6).f('#7a5e48');
          shade(g, d, () => g.fillRect(8, 4, 8, 12));
          d.e(8, 11.6, 3, 2.2).f('#a8866a', 0);
          for (const s of [-1, 1]) { d.e(8 + s * 5, 11.4 - f * 0.6, 1.6, 1.1, s * 0.4).f('#e0cdb0', 0.45); g.strokeStyle = LINE; g.lineWidth = 0.35; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(8 + s * 5.8, 11 + k * 0.5 - f * 0.6); g.lineTo(8 + s * 6.7, 11.2 + k * 0.6 - f * 0.6); g.stroke(); } }
          for (const x of [6.4, 9.6]) { g.fillStyle = '#2a2220'; d.e(x, 8.4, 0.5, 0.45); g.fill(); }
          d.e(8, 9.8, 1.2, 0.9).f('#3a2a26', 0.4);
          g.strokeStyle = '#4a382c'; g.lineWidth = 0.35; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(8 + s * 1.2, 10); g.lineTo(8 + s * 3, 9.6); g.stroke(); }
        } else if (kind === 'toz') {
          g.save(); g.translate(8, 9.8); g.rotate(f ? 0.18 : -0.06);
          g.beginPath(); [[-5.4, 1], [-4.6, -3], [-1.4, -5], [2.6, -4.8], [5.2, -1.6], [5, 2.6], [1.8, 4.6], [-2.8, 4.4]].forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
          d.f('#9a948c'); shade(g, d, () => g.fillRect(0, -6, 7, 12));
          g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-2, -3.6); g.lineTo(-0.6, -1.4); g.moveTo(2.4, 1.6); g.lineTo(3.6, 3.4); g.stroke();
          g.restore();
          for (const x of [6.4, 9.6]) { g.fillStyle = '#2a2220'; d.e(x, 9.4, 0.55, 0.7); g.fill(); }
          g.strokeStyle = '#3a3430'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(5.4, 8); g.lineTo(7, 8.5); g.moveTo(10.6, 8); g.lineTo(9, 8.5); g.stroke();
        } else {                                   // balçık (ve tanınmayan türler)
          const sq = f ? 0.5 : 0, col = kind === 'bocek' ? '#7ea85a' : '#a8805e';
          g.beginPath(); g.moveTo(2.2, 14.2); g.quadraticCurveTo(1.8 + sq, 5 + sq, 8, 4.6 + sq); g.quadraticCurveTo(14.2 - sq, 5 + sq, 13.8, 14.2);
          g.quadraticCurveTo(12.4, 15.2, 11.4, 14.2); g.quadraticCurveTo(10, 15.4, 8.6, 14.4); g.quadraticCurveTo(6.4, 15.4, 5, 14.3); g.quadraticCurveTo(3.4, 15, 2.2, 14.2);
          d.f(col);
          shade(g, d, () => { g.fillRect(9, 0, 8, 16); g.fillRect(0, 12.4, 16, 4); });
          d.e(5.4, 7.6, 1.3, 0.7, -0.6).f('rgba(255,255,255,.35)', 0);
          for (const x of [6.3, 9.7]) { d.e(x, 9.4 + sq * 0.4, 1.05, 1.2).f('#f2eee6', 0.4); g.fillStyle = '#2a2220'; d.e(x + 0.15, 9.6 + sq * 0.4, 0.55); g.fill(); }
          g.strokeStyle = '#3c5a2c'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(6.8, 12); g.quadraticCurveTo(8, 12.6, 9.2, 12); g.stroke();
        }
      }));
    }
    // Klasik yuvarlak bomba: metal ağız, fitil, küçük kıvılcım.
    function bomb(frame) {
      return memo('fb' + frame, () => mkF(1, 1, (g, d) => {
        const r = [5, 5.3, 4.9][frame % 3];
        d.e(8, 15, 4.6, 0.8).f('rgba(0,0,0,.2)', 0);
        d.e(8, 9.6, r).f('#34343c', 0.6);
        shade(g, d, () => { g.beginPath(); g.arc(9.6, 11.2, r, 0, Math.PI * 2); g.fill(); }, 'rgba(0,0,0,.28)');
        d.e(6.2, 7.6, 1.4, 0.9, -0.6).f('rgba(255,255,255,.22)', 0);
        d.r(6.7, 3.4, 2.6, 2, 0.5).f('#7a7a84', 0.5);
        g.beginPath(); g.moveTo(8, 3.4); g.quadraticCurveTo(8.6, 1.4, 10.6, 1.6); d.s('#8a6a4a', 0.7);
        d.e(10.8, 1.6, [0.9, 1.2, 0.8][frame % 3]).f('#f0a848', 0); d.e(10.8, 1.6, 0.45).f('#fff0c0', 0);
      }));
    }
    function flame(mask, ph) {
      return memo(`ff${mask}${ph}`, () => mkF(1, 1, (g) => {
        const k = [1, 0.84, 0.62][ph];
        for (const [col, hw] of [['#d8642c', 5.8 * k], ['#eca048', 4 * k], ['#f8e0a0', 2 * k]]) {
          g.fillStyle = col;
          const R = (x, y, w, h) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, hw) : g.rect(x, y, w, h); g.fill(); };
          if (mask & 1) R(-1, 8 - hw, 9.5, hw * 2);
          if (mask & 2) R(7.5, 8 - hw, 9.5, hw * 2);
          if (mask & 4) R(8 - hw, -1, hw * 2, 9.5);
          if (mask & 8) R(8 - hw, 7.5, hw * 2, 9.5);
          g.beginPath(); g.arc(8, 8, hw + (mask & 16 ? 0.8 * k : 0), 0, Math.PI * 2); g.fill();
        }
      }));
    }
    function item(kind) {
      return memo('fi' + kind, () => mkF(1, 1, (g, d) => {
        d.r(1.4, 1.4, 13.2, 13.2, 2.6).f('#c8b48a', 0.6);
        d.r(2.6, 2.6, 10.8, 10.8, 1.8).f('#efe6d2', 0);
        if (kind === 'bomb') { d.e(8, 9.2, 3.2).f('#34343c', 0.45); d.r(7.1, 5, 1.8, 1.4, 0.4).f('#7a7a84', 0.35); g.fillStyle = '#d8642c'; g.font = 'bold 5px sans-serif'; g.textAlign = 'center'; g.fillText('+', 11.6, 6.6); }
        else if (kind === 'fire') { g.beginPath(); g.moveTo(8, 3.8); g.bezierCurveTo(12, 7, 11.6, 12.4, 8, 12.4); g.bezierCurveTo(4.4, 12.4, 4, 8.4, 6.4, 6.4); g.bezierCurveTo(6.6, 8, 7.6, 8.4, 7.6, 8.4); g.bezierCurveTo(7.2, 6.4, 8, 3.8, 8, 3.8); d.f('#d8642c', 0.45); d.e(8, 10.6, 1.6, 1.4).f('#f2c46a', 0); }
        else if (kind === 'speed') { g.beginPath(); g.moveTo(6, 4.2); g.lineTo(9, 4.2); g.lineTo(9.2, 9); g.lineTo(12.4, 10.2); g.lineTo(12.4, 12.2); g.lineTo(5.6, 12.2); g.closePath(); d.f('#9a6a44', 0.45); g.fillStyle = '#4e3a30'; g.fillRect(5.6, 11.2, 6.8, 1); g.strokeStyle = '#8aa0b8'; g.lineWidth = 0.6; for (const y of [6, 8.2, 10.4]) { g.beginPath(); g.moveTo(2.8, y); g.lineTo(4.6, y); g.stroke(); } }
        else { g.beginPath(); g.moveTo(4, 10.2); g.quadraticCurveTo(4.2, 4.8, 8, 4.6); g.quadraticCurveTo(11.8, 4.8, 12, 10.2); g.closePath(); d.f('#e0b048', 0.45); d.r(3.2, 9.6, 9.6, 1.6, 0.8).f('#b88a34', 0.4); d.e(8, 7.2, 1.1).f('#f4e6a8', 0.35); }
      }));
    }
    function door(open) {
      return memo('fd' + open, () => mkF(1, 1, (g, d) => {
        d.e(8, 8.4, 6.6, 6.2).f(open ? '#2e2622' : '#4a3e36', 0.6);
        for (const x of [5.4, 10.6]) { g.beginPath(); g.moveTo(x, 2.8); g.lineTo(x, 14.2); d.s(LINE, 1.3); d.s('#b08a5c', 0.75); }
        for (let y = 4.2; y <= 13; y += 2.6) { g.beginPath(); g.moveTo(5.4, y); g.lineTo(10.6, y); d.s(LINE, 1.1); d.s('#c49c6c', 0.6); }
        if (!open) { d.r(2.6, 6.8, 10.8, 3, 1).f('#7a5a3c', 0.5); d.e(8, 8.3, 0.6).f('#c8b070', 0); }
      }));
    }
    return {
      player, enemy, bomb, flame, item, door,
      playerFlash: (i, d2, f) => memo(`fpf${i}${d2}${f}`, () => sil(player(i, d2, f))),
      enemyFlash: (k, f) => memo(`fef${k}${f}`, () => sil(enemy(k, f))),
    };
  }
  Object.assign(ALT, figures('#2a2a26'));
  window.BUS_ALT = ALT;
})();
