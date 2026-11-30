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
  window.BUS_ALT = ALT;
})();
