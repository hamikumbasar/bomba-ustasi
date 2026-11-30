// Görünüm denemesi: TOPRAK MAT
// Maden teması kalır ama sakinleşir: soluk toprak tonları, düşük kontrast,
// degrade/parıltı yok, siyah kalın kontur yerine aynı rengin koyusuyla ince çizgi.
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
  const ell = (g, x, y, rx, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  const fill = (g, c, line, lw = 0.45) => { g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
  const silhouette = (src) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(255,250,240,.85)'; g.fillRect(0, 0, c.width, c.height); return c; };

  const FLOOR = '#7a6656', FLOOR2 = '#776353', ROCK = '#8e877e', ROCK_L = '#6f6961', SOIL = '#9a7a5e', SOIL_L = '#7a5f48', INK = '#4a3e36';
  const rock = (g) => { g.fillStyle = FLOOR; g.fillRect(0, 0, 16, 16); rr(g, 1.2, 1.2, 13.6, 13.6, 4); fill(g, ROCK, ROCK_L, 0.6); };
  const ALT = {
    bg: '#2a241f',
    floor: (v) => memo('floor' + v, () => mk(1, 1, (g) => { g.fillStyle = v ? FLOOR2 : FLOOR; g.fillRect(0, 0, 16, 16); })),
    floorShadow: () => memo('fs', () => mk(1, 1, (g) => { g.fillStyle = 'rgba(40,30,24,.18)'; g.fillRect(0, 0, 16, 2.5); })),
    pillar: () => memo('pillar', () => mk(1, 1, rock)),
    extra: () => memo('extra', () => mk(1, 1, (g) => { g.fillStyle = FLOOR; g.fillRect(0, 0, 16, 16); rr(g, 2, 1, 3, 15, 1); fill(g, '#9a8064', '#7a6450'); rr(g, 11, 1, 3, 15, 1); fill(g, '#9a8064', '#7a6450'); rr(g, 0.5, 1, 15, 3, 1); fill(g, '#a88a6c', '#7a6450'); })),
    border: () => memo('border', () => mk(1, 1, (g) => { g.fillStyle = '#5a5048'; g.fillRect(0, 0, 16, 16); rr(g, 0.8, 0.8, 14.4, 14.4, 3); fill(g, ROCK_L, '#5a544c', 0.6); })),
    crate: (stage) => memo('crate' + stage, () => mk(1, 1, (g) => {
      rr(g, 1.4, 1.8, 13.2, 13, 3); fill(g, [SOIL, '#8c705a', '#7c6450'][stage], SOIL_L, 0.6);
      g.fillStyle = SOIL_L; for (const [x, y] of [[5, 6], [10, 8], [7, 11.4], [11.4, 12]]) { ell(g, x, y, 0.7, 0.55); g.fill(); }
      if (stage) { g.beginPath(); g.moveTo(5, 3); g.lineTo(7, 8); g.lineTo(6, 12); g.strokeStyle = SOIL_L; g.lineWidth = 0.6; g.stroke(); }
    })),
    bomb: (f) => memo('bomb' + f, () => mk(1, 1, (g) => {
      const s = [1, 1.04, 0.98][f % 3];
      g.save(); g.translate(8, 9); g.scale(s, s); g.translate(-8, -9);
      for (const x of [5.4, 8, 10.6]) { rr(g, x - 1.3, 5.4, 2.6, 9, 1); fill(g, '#b0503c', '#8a3c2e'); }
      g.fillStyle = '#c8b494'; g.fillRect(3.8, 10, 8.4, 1.2);
      g.restore();
      g.beginPath(); g.moveTo(8, 5.4); g.quadraticCurveTo(8.4, 3, 10.2, 2.8); g.strokeStyle = INK; g.lineWidth = 0.5; g.stroke();
      ell(g, 10.4, 2.8, 0.8); fill(g, '#e0a050');
    })),
    flame: (mask, ph) => memo(`fl${mask}${ph}`, () => mk(1, 1, (g) => {
      const k = [1, 0.85, 0.65][ph];
      for (const [col, hw] of [['#d0784a', 5.4 * k], ['#e8b878', 2.8 * k]]) {
        g.fillStyle = col;
        if (mask & 1) { rr(g, 0, 8 - hw, 9, hw * 2, hw); g.fill(); }
        if (mask & 2) { rr(g, 7, 8 - hw, 9, hw * 2, hw); g.fill(); }
        if (mask & 4) { rr(g, 8 - hw, 0, hw * 2, 9, hw); g.fill(); }
        if (mask & 8) { rr(g, 8 - hw, 7, hw * 2, 9, hw); g.fill(); }
        ell(g, 8, 8, hw); g.fill();
      }
    })),
    item: (kind) => memo('it' + kind, () => mk(1, 1, (g) => {
      rr(g, 2, 2, 12, 12, 3); fill(g, '#d8ccb4', '#a8987c', 0.6);
      g.fillStyle = INK;
      if (kind === 'bomb') { for (const x of [6.4, 9.6]) { rr(g, x - 1.1, 5.6, 2.2, 6, 0.8); fill(g, '#b0503c'); } }
      else if (kind === 'fire') { g.beginPath(); g.moveTo(8, 4); g.quadraticCurveTo(11.6, 8, 10.4, 10.6); g.quadraticCurveTo(8, 12.8, 5.6, 10.6); g.quadraticCurveTo(4.4, 8, 8, 4); fill(g, '#d0784a'); }
      else if (kind === 'speed') { g.fillStyle = '#7a6a8a'; g.fillRect(6, 4.4, 3, 5.4); g.fillRect(6, 9, 5.6, 2.8); }
      else { g.beginPath(); g.moveTo(4.4, 10); g.quadraticCurveTo(4.4, 5, 8, 5); g.quadraticCurveTo(11.6, 5, 11.6, 10); g.closePath(); fill(g, '#c8a050'); }
    })),
    door: (open) => memo('door' + open, () => mk(1, 1, (g) => {
      ell(g, 8, 8.4, 6.4, 6); fill(g, open ? '#4a3e36' : '#5a4c42', '#40362e', 0.6);
      g.fillStyle = open ? '#c8a878' : '#8a7660';
      for (const x of [5.6, 10]) g.fillRect(x, 3, 0.8, 10.6);
      for (let y = 4.6; y < 13.6; y += 2.6) g.fillRect(5.6, y, 5.2, 0.7);
    })),
    player: (i, dir, frame) => memo(`p${i}${dir}${frame}`, () => mk(1, 1, (g) => {
      const col = S.PLAYER_COLORS[i].h, step = frame === 1 ? 0.6 : frame === 2 ? -0.6 : 0;
      for (const [x, d] of [[5.8, step], [10.2, -step]]) { ell(g, x + d, 14.3, 1.6, 1); fill(g, '#4a3e36'); }
      rr(g, 4.2, 8.6, 7.6, 5.4, 2.4); fill(g, '#5a6a7a', '#46525e');
      ell(g, 8, 6.4, 3.9, 3.5); fill(g, dir === 'up' ? '#5e4636' : '#d8b496', '#b0907a');
      if (dir !== 'up') {
        const o = dir === 'left' ? -1.1 : dir === 'right' ? 1.1 : 0;
        g.fillStyle = INK; ell(g, 6.6 + o, 6.6, 0.45, 0.6); g.fill(); ell(g, 9.4 + o, 6.6, 0.45, 0.6); g.fill();
        g.fillStyle = '#6a4a3a'; rr(g, 6.2 + o, 8.2, 3.6, 0.9, 0.45); g.fill();
      }
      g.beginPath(); g.moveTo(3.8, 5.4); g.quadraticCurveTo(4, 1.6, 8, 1.6); g.quadraticCurveTo(12, 1.6, 12.2, 5.4); g.closePath(); fill(g, col, '#00000033');
      rr(g, 3.2, 4.8, 9.6, 1.2, 0.6); fill(g, col);
    })),
    enemy: (kind, frame) => memo(`en${kind}${frame}`, () => mk(1, 1, (g) => {
      const col = { bocek: '#7f9a62', toz: '#9a948a', kostebek: '#8a7058' }[kind] || '#a88060';
      const sq = frame % 2 ? 0.4 : 0;
      g.beginPath(); g.moveTo(2.4, 14); g.quadraticCurveTo(2 + sq, 4.6 + sq, 8, 4.4 + sq); g.quadraticCurveTo(14 - sq, 4.6 + sq, 13.6, 14); g.closePath();
      fill(g, col, '#00000030', 0.5);
      g.fillStyle = INK; ell(g, 6.4, 9.2, 0.6, 0.8); g.fill(); ell(g, 9.6, 9.2, 0.6, 0.8); g.fill();
    })),
  };
  ALT.playerFlash = (i, d, f) => memo(`pf${i}${d}${f}`, () => silhouette(ALT.player(i, d, f)));
  ALT.enemyFlash = (k, f) => memo(`ef${k}${f}`, () => silhouette(ALT.enemy(k, f)));
  window.BUS_ALT = ALT;
})();
