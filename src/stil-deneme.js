// Görünüm denemesi: MİNİMAL
// En sakin seçenek: koyu, düz arka plan; bloklar yuvarlak köşeli düz kareler,
// karakterler basit şekiller (daire gövde, iki nokta göz). Çizgi, doku ve
// parlama yok; renkler az ve yumuşak. Şimdilik yalnız 1-1 bölümünde kullanılır.
(function () {
  'use strict';
  const S = window.BUS, cache = new Map();
  const memo = (k, fn) => { const key = S.size() + ':' + k; if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };
  function mk(w, h, fn) {
    const px = S.size(), c = document.createElement('canvas');
    c.width = Math.round(px * w); c.height = Math.round(px * h);
    const g = c.getContext('2d'); g.scale(px / 16, px / 16); fn(g); return c;
  }
  const ell = (g, x, y, rx, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  const fill = (g, c) => { g.fillStyle = c; g.fill(); };
  const silhouette = (src) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(0, 0, c.width, c.height); return c; };

  const FLOOR = '#34383c', WALL = '#5a6066', SOFT = '#8a7a66', INK = '#1e2124';
  const ALT = {
    bg: '#25282b',
    floor: () => memo('floor', () => mk(1, 1, (g) => { g.fillStyle = FLOOR; g.fillRect(0, 0, 16, 16); g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(0, 0, 16, 0.4); g.fillRect(0, 0, 0.4, 16); })),
    floorShadow: () => memo('fs', () => mk(1, 1, () => {})),
    pillar: () => memo('pillar', () => mk(1, 1, (g) => { g.fillStyle = FLOOR; g.fillRect(0, 0, 16, 16); rr(g, 1, 1, 14, 14, 3); fill(g, WALL); })),
    extra: () => memo('extra', () => mk(1, 1, (g) => { g.fillStyle = FLOOR; g.fillRect(0, 0, 16, 16); rr(g, 1, 1, 14, 14, 3); fill(g, WALL); })),
    border: () => memo('border', () => mk(1, 1, (g) => { g.fillStyle = '#4a4f54'; g.fillRect(0, 0, 16, 16); })),
    crate: (stage) => memo('crate' + stage, () => mk(1, 1, (g) => {
      g.globalAlpha = [1, 0.75, 0.5][stage];
      rr(g, 1.5, 1.5, 13, 13, 3); fill(g, SOFT);
      g.fillStyle = 'rgba(0,0,0,.12)'; rr(g, 1.5, 9, 13, 5.5, [0, 0, 3, 3]); g.fill();
    })),
    bomb: (f) => memo('bomb' + f, () => mk(1, 1, (g) => {
      ell(g, 8, 9, [4.6, 5, 4.4][f % 3]); fill(g, '#1a1c1f');
      ell(g, 11.4, 4, 1.2); fill(g, ['#e0a040', '#f0c060', '#d08030'][f % 3]);
    })),
    flame: (mask, ph) => memo(`fl${mask}${ph}`, () => mk(1, 1, (g) => {
      const hw = [4.6, 3.8, 2.8][ph]; g.fillStyle = ['#e8a050', '#e0904a', '#c87a44'][ph];
      if (mask & 1) g.fillRect(0, 8 - hw, 8, hw * 2);
      if (mask & 2) g.fillRect(8, 8 - hw, 8, hw * 2);
      if (mask & 4) g.fillRect(8 - hw, 0, hw * 2, 8);
      if (mask & 8) g.fillRect(8 - hw, 8, hw * 2, 8);
      ell(g, 8, 8, hw); g.fill();
    })),
    item: (kind) => memo('it' + kind, () => mk(1, 1, (g) => {
      rr(g, 2.5, 2.5, 11, 11, 3); fill(g, '#d0d4d8');
      g.fillStyle = INK; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText({ bomb: '+', fire: '↔', speed: '»', helmet: '◒' }[kind] || '?', 8, 8.4);
    })),
    door: (open) => memo('door' + open, () => mk(1, 1, (g) => {
      g.fillStyle = FLOOR; g.fillRect(0, 0, 16, 16);
      rr(g, 2.5, 2.5, 11, 11, 3); fill(g, open ? '#7aa07a' : '#4a4f54');
      g.fillStyle = open ? '#e8f0e8' : '#6a7076';
      g.beginPath(); g.moveTo(8, 4.6); g.lineTo(11, 8.4); g.lineTo(5, 8.4); g.closePath(); g.fill(); g.fillRect(7, 8.2, 2, 3.4);
    })),
    player: (i, dir, frame) => memo(`p${i}${dir}${frame}`, () => mk(1, 1, (g) => {
      const bob = frame ? 0.4 : 0;
      ell(g, 8, 9 - bob, 5.4); fill(g, '#e8e4dc');
      g.beginPath(); g.ellipse(8, 7.2 - bob, 5.6, 4.4, 0, Math.PI, Math.PI * 2); g.closePath(); fill(g, S.PLAYER_COLORS[i].H);
      if (dir !== 'up') { const o = dir === 'left' ? -1.4 : dir === 'right' ? 1.4 : 0; g.fillStyle = INK; ell(g, 6.4 + o, 9.6 - bob, 0.7); g.fill(); ell(g, 9.6 + o, 9.6 - bob, 0.7); g.fill(); }
    })),
    enemy: (kind, frame) => memo(`en${kind}${frame}`, () => mk(1, 1, (g) => {
      const col = { bocek: '#8aaa6a', toz: '#9a9ea4', kostebek: '#a08268' }[kind] || '#c08a6a', s = frame % 2 ? 0.3 : 0;
      ell(g, 8, 9, 5.4 + s, 5.2 - s); fill(g, col);
      g.fillStyle = INK; ell(g, 6.4, 8.4, 0.7); g.fill(); ell(g, 9.6, 8.4, 0.7); g.fill();
    })),
  };
  ALT.playerFlash = (i, d, f) => memo(`pf${i}${d}${f}`, () => silhouette(ALT.player(i, d, f)));
  ALT.enemyFlash = (k, f) => memo(`ef${k}${f}`, () => silhouette(ALT.enemy(k, f)));
  window.BUS_ALT = ALT;
})();
