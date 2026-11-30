// Bomba Ustası — ekranlar, çizim, giriş ve ses.
// Çizim ekranın gerçek çözünürlüğünde yapılır (telefon, Full HD, 4K); yatay
// ekranda bilgiler arenanın iki yanında, dikey ekranda üstte durur.
(function () {
  'use strict';
  const BU = window.BU, S = window.BUS;
  const { COLS, ROWS, FLOOR, WALL, CRATE, idx, RULES, ITEMS } = BU;

  // ---------- ekran ve yerleşim ----------
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  if (/BlokTV|BombaTV/.test(navigator.userAgent) || params.has('tv')) document.body.classList.add('tv');

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* yok say */ } },
  };
  let muted = store.get('bu-ses', false);

  let W = 1280, H = 720;
  const L = { T: 48, ax: 0, ay: 0, aw: 0, ah: 0, portrait: false, top: 0 };
  function layout() {
    L.portrait = W / H < 1.15;
    if (!L.portrait) {
      L.T = Math.max(8, Math.floor(Math.min(H / (ROWS + 0.5), W / (COLS + 9))));
      L.aw = COLS * L.T; L.ah = ROWS * L.T;
      L.ax = Math.round((W - L.aw) / 2); L.ay = Math.round((H - L.ah) / 2); L.top = 0;
    } else {
      L.top = Math.round(Math.min(W * 0.2, H * 0.14));
      L.T = Math.max(8, Math.floor(Math.min(W / (COLS + 0.4), (H - L.top) / (ROWS + 0.3))));
      L.aw = COLS * L.T; L.ah = ROWS * L.T;
      L.ax = Math.round((W - L.aw) / 2); L.ay = L.top + Math.round((H - L.top - L.ah) / 2);
    }
    S.setSize(L.T);
  }
  function fitCanvas() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
    let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (!w || !h) { w = 1280; h = 720; }
    const k = Math.min(1, 3840 / w); w = Math.round(w * k); h = Math.round(h * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    W = w; H = h; layout();
  }
  if (window.ResizeObserver) new ResizeObserver(fitCanvas).observe(canvas);
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  // ---------- yazı ve paneller ----------
  const FONT = '"Baloo 2", "Fredoka", "Nunito", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  function text(s, x, y, col = '#f2ece2', size = 20, align = 'left', outline = '#120e0c', weight = 800) {
    ctx.font = `${weight} ${Math.round(size)}px ${FONT}`;
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (outline) { ctx.lineWidth = Math.max(2, size * 0.2); ctx.strokeStyle = outline; ctx.strokeText(s, x, y); }
    ctx.fillStyle = col; ctx.fillText(s, x, y);
  }
  function textW(s, size, weight = 800) { ctx.font = `${weight} ${Math.round(size)}px ${FONT}`; return ctx.measureText(s).width; }
  function panel(x, y, w, h, r, fill = 'rgba(20,18,16,.9)', stroke = 'rgba(240,160,40,.95)', lw = 0) {
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = lw || Math.max(2, r * 0.18); ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  const upper = (s) => s.toLocaleUpperCase('tr-TR');

  // ---------- ses (sentezlenmiş) ----------
  let ac = null, lastBoom = 0, lastShrink = 0;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type = 'square', vol = 0.08, slide = 0, delay = 0) {
    if (muted || !ac) return;
    const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol = 0.25, cutoff = 1200, delay = 0) {
    if (muted || !ac) return;
    const t0 = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t0); f.frequency.exponentialRampToValueAtTime(80, t0 + dur);
    g.gain.setValueAtTime(vol, t0); src.connect(f).connect(g).connect(ac.destination); src.start(t0);
  }
  const sfx = {
    place: () => tone(330, 0.07, 'square', 0.06, 0.6),
    boom: () => { const n = performance.now(); if (n - lastBoom < 70) return; lastBoom = n; noise(0.55, 0.32, 1600); tone(90, 0.3, 'triangle', 0.12, 0.4); },
    pickup: () => { tone(523, 0.07, 'square', 0.06); tone(659, 0.07, 'square', 0.06, 0, 0.07); tone(784, 0.1, 'square', 0.06, 0, 0.14); },
    die: () => { tone(440, 0.6, 'square', 0.08, 0.25); tone(220, 0.5, 'triangle', 0.06, 0.3, 0.2); },
    enemy: () => tone(880, 0.12, 'square', 0.05, 0.4),
    door: () => { tone(392, 0.12, 'triangle', 0.08); tone(587, 0.2, 'triangle', 0.08, 0, 0.12); },
    clear: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'square', 0.06, 0, i * 0.12)),
    over: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, 0, i * 0.2)),
    round: () => [392, 523, 659].forEach((f, i) => tone(f, 0.12, 'square', 0.06, 0, i * 0.1)),
    win: () => [523, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.15, 'square', 0.06, 0, i * 0.13)),
    shrink: () => { const n = performance.now(); if (n - lastShrink < 120) return; lastShrink = n; tone(70, 0.12, 'triangle', 0.1, 0.6); },
    helmet: () => { tone(1200, 0.08, 'square', 0.05, 0.5); noise(0.12, 0.12, 3000); },
    move: () => tone(660, 0.04, 'square', 0.04),
    bossHit: () => { tone(160, 0.25, 'sawtooth', 0.09, 0.5); noise(0.2, 0.18, 2400); },
    bossDown: () => { noise(1.4, 0.4, 900); [196, 165, 131, 98].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.08, 0.7, i * 0.25)); },
    charge: () => tone(110, 0.5, 'sawtooth', 0.07, 2.5),
    slam: () => { tone(70, 0.9, 'square', 0.06, 0.8); tone(140, 0.12, 'square', 0.05, 1, 0.3); tone(140, 0.12, 'square', 0.05, 1, 0.6); },
    spawn: () => tone(300, 0.15, 'triangle', 0.06, 1.8),
    select: () => { tone(523, 0.06, 'square', 0.05); tone(784, 0.08, 'square', 0.05, 0, 0.06); },
  };

  // ---------- durum ----------
  const TOTAL = (window.BU_LEVELS || []).length || 50;
  const stageLabel = (n) => Math.ceil(n / 10) + '-' + (((n - 1) % 10) + 1);
  const worldName = (w) => ((window.BU_WORLDS || [])[w - 1] || { name: '' }).name;
  const MENU_TITLE = () => {
    const items = [{ id: 'story', label: 'TEK OYUNCU' }];
    const max = Math.min(TOTAL, store.get('bu-kayit', 1));
    if (max > 1) items.push({ id: 'continue', label: 'DEVAM: BÖLÜM ' + stageLabel(max) });
    items.push({ id: 'levels', label: 'BÖLÜMLER' }, { id: 'battle', label: 'KAPIŞMA' }, { id: 'help', label: 'NASIL OYNANIR' });
    return items;
  };
  const SLOT_TYPES = ['key1', 'key2', 'cpu', 'off'];
  const SLOT_LABEL = { key1: 'OKLAR', key2: 'WASD', cpu: 'BİLGİSAYAR', off: 'YOK', phone: 'TELEFON' };
  const app = {
    screen: 'title', menuIndex: 0, pauseIndex: 0, lobbyIndex: 0, levelSel: 1, fromGallery: false,
    slots: [{ type: 'key1' }, { type: 'cpu' }, { type: 'cpu' }, { type: 'off' }], map: 0,
    G: null, fx: [], shake: 0, seed: 1, deco: null,
  };
  window.__bu = { app, BU };

  function decoArena() {
    const G = BU.create();
    BU.setupBattle(G, [null, null, null, null], 1, 11);
    return G;
  }
  app.deco = decoArena();

  // Bölümler ekranı: her bölümün başlangıç hâli (bir kez kurulur, önbellekte tutulur).
  const previews = new Map();
  function preview(stage) {
    if (!previews.has(stage)) { const G = BU.create(); BU.setupStory(G, stage, false); previews.set(stage, G); }
    return previews.get(stage);
  }
  function toLevels() { app.screen = 'levels'; app.G = null; app.fromGallery = false; clearInputs(); }

  function startStory(stage, fromGallery = false) {
    app.fromGallery = fromGallery;
    const G = BU.create();
    BU.setupStory(G, stage, false);
    G.lives = RULES.startLives; G.score = 0;
    app.G = G; app.screen = 'story'; app.fx = [];
    clearInputs();
  }
  function battleSlots() { return app.slots.map((s) => (s.type === 'off' ? null : { cpu: s.type === 'cpu' })); }
  // 0 karışık, 1..5 dünyalar
  const battleWorld = (round) => (app.map ? app.map : 1 + ((app.seed + round * 7) % 5));
  function startBattle() {
    app.seed = (Date.now() % 100000) + 1;
    const G = BU.create();
    BU.setupBattle(G, battleSlots(), 1, app.seed, battleWorld(1));
    app.G = G; app.screen = 'battle'; app.fx = [];
    clearInputs();
  }
  function toTitle() {
    if (app.fromGallery) { toLevels(); return; } // bölümler ekranından açılan oyun oraya döner
    app.screen = 'title'; app.G = null; app.menuIndex = 0; clearInputs();
  }
  function toLobby() { app.screen = 'lobby'; app.G = null; app.lobbyIndex = 5; assignPhones(); clearInputs(); }

  // ---------- giriş ----------
  const held = { key1: [], key2: [], touch: [] };
  const bombQueue = new Set(); // 'key1' | 'key2' | 'touch' | 'phone:<id>'
  const phones = new Map(); // id -> { dir, slot }
  function clearInputs() { held.key1 = []; held.key2 = []; held.touch = []; bombQueue.clear(); for (const p of phones.values()) p.dir = null; }
  const lastOf = (a) => (a.length ? a[a.length - 1] : null);

  const KEY_DIR = {
    ArrowUp: ['key1', 'up'], ArrowDown: ['key1', 'down'], ArrowLeft: ['key1', 'left'], ArrowRight: ['key1', 'right'],
    w: ['key2', 'up'], s: ['key2', 'down'], a: ['key2', 'left'], d: ['key2', 'right'],
  };
  const BOMB_KEYS = { ' ': 'key1', Enter: 'key1', f: 'key2' };

  function inGame() { return app.screen === 'story' || app.screen === 'battle'; }
  function playing() { return inGame() && app.G && !app.G.paused && !['over', 'matchEnd', 'end'].includes(app.G.phase); }

  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    audio();
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (KEY_DIR[k] || BOMB_KEYS[k]) e.preventDefault();
    if (k === 'm') { muted = !muted; store.set('bu-ses', muted); showButtons(); return; }
    if (playing()) {
      if (KEY_DIR[k]) { const [set, d] = KEY_DIR[k]; held[set] = held[set].filter((x) => x !== d); held[set].push(d); return; }
      if (BOMB_KEYS[k] && !e.repeat) { bombQueue.add(BOMB_KEYS[k]); return; }
      if (k === 'p') { togglePause(); return; }
      if (k === 'Escape') { togglePause(); return; }
      return;
    }
    // menüler
    const d = KEY_DIR[k] ? KEY_DIR[k][1] : null;
    if (d) nav(d);
    else if ((k === 'Enter' || k === ' ' || k === 'f') && !e.repeat) confirm();
    else if (k === 'Escape' || k === 'Backspace') back();
    else if (k === 'p' && inGame()) togglePause();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (KEY_DIR[k]) { const [set, d] = KEY_DIR[k]; held[set] = held[set].filter((x) => x !== d); }
  });
  window.addEventListener('blur', () => { held.key1 = []; held.key2 = []; held.touch = []; if (playing()) togglePause(true); });

  function togglePause(force) {
    const G = app.G;
    if (!G || !inGame() || ['over', 'matchEnd', 'end'].includes(G.phase)) return;
    G.paused = force === true ? true : !G.paused;
    app.pauseIndex = 0;
    clearInputs();
  }

  function nav(d) {
    if (app.screen === 'title') {
      const n = MENU_TITLE().length;
      if (d === 'up' || d === 'down') { app.menuIndex = (app.menuIndex + (d === 'up' ? n - 1 : 1)) % n; sfx.move(); }
    } else if (app.screen === 'levels') {
      // sağ/sol: bir bölüm, yukarı/aşağı: bir dünya (10 bölüm)
      const step = { left: -1, right: 1, up: -10, down: 10 }[d];
      app.levelSel = ((app.levelSel - 1 + step + TOTAL * 10) % TOTAL) + 1; sfx.move();
    } else if (app.screen === 'lobby') {
      if (d === 'up' || d === 'down') { app.lobbyIndex = (app.lobbyIndex + (d === 'up' ? 5 : 1)) % 6; sfx.move(); }
      else if (app.lobbyIndex < 4) { cycleSlot(app.lobbyIndex, d === 'right' ? 1 : -1); sfx.move(); }
      else if (app.lobbyIndex === 4) { app.map = (app.map + (d === 'right' ? 1 : 5)) % 6; sfx.move(); }
    } else if (inGame() && app.G && app.G.paused) {
      if (d === 'up' || d === 'down') { app.pauseIndex = 1 - app.pauseIndex; sfx.move(); }
    }
  }
  function confirm() {
    audio();
    if (app.screen === 'title') {
      const it = MENU_TITLE()[app.menuIndex];
      sfx.select();
      if (it.id === 'story') startStory(1);
      else if (it.id === 'continue') startStory(store.get('bu-kayit', 1));
      else if (it.id === 'levels') toLevels();
      else if (it.id === 'battle') toLobby();
      else app.screen = 'help';
    } else if (app.screen === 'help') { sfx.select(); app.screen = 'title'; }
    else if (app.screen === 'levels') { sfx.select(); startStory(app.levelSel, true); }
    else if (app.screen === 'lobby') {
      if (app.lobbyIndex < 4) { cycleSlot(app.lobbyIndex, 1); sfx.move(); return; }
      if (app.lobbyIndex === 4) { app.map = (app.map + 1) % 6; sfx.move(); return; }
      if (app.slots.filter((s) => s.type !== 'off').length >= 2) { sfx.select(); startBattle(); }
    } else if (inGame() && app.G) {
      const G = app.G;
      if (G.paused) { if (app.pauseIndex === 0) togglePause(); else toTitle(); sfx.select(); }
      else if (G.phase === 'over' || G.phase === 'end') toTitle();
      else if (G.phase === 'matchEnd') toLobby();
    }
  }
  function back() {
    if (app.screen === 'help' || app.screen === 'lobby' || app.screen === 'levels') { app.screen = 'title'; app.menuIndex = 0; }
    else if (inGame()) togglePause();
  }
  function cycleSlot(i, step) {
    const s = app.slots[i];
    if (s.type === 'phone') return; // telefon bağlıyken yuva onundur
    const used = new Set(app.slots.filter((x, j) => j !== i).map((x) => x.type));
    let t = SLOT_TYPES.indexOf(s.type);
    for (let k = 0; k < SLOT_TYPES.length; k++) {
      t = (t + step + SLOT_TYPES.length) % SLOT_TYPES.length;
      const cand = SLOT_TYPES[t];
      if ((cand === 'key1' || cand === 'key2') && used.has(cand)) continue;
      s.type = cand; return;
    }
  }

  // Oyunculara giriş: her sabit adımda.
  function dirForSlot(i) {
    const G = app.G;
    if (G.mode === 'story') {
      let d = lastOf(held.key1) || lastOf(held.key2) || lastOf(held.touch);
      if (!d) for (const p of phones.values()) if (p.dir) { d = p.dir; break; }
      return d;
    }
    const s = app.slots[i];
    if (s.type === 'key1') return lastOf(held.key1) || lastOf(held.touch);
    if (s.type === 'key2') return lastOf(held.key2);
    if (s.type === 'phone') { const p = phones.get(s.phone); return p ? p.dir : null; }
    return null;
  }
  function bombForSlot(i) {
    const G = app.G;
    if (G.mode === 'story') {
      for (const k of [...bombQueue]) { bombQueue.delete(k); return true; }
      return false;
    }
    const s = app.slots[i];
    const key = s.type === 'key1' ? ['key1', 'touch'] : s.type === 'key2' ? ['key2'] : s.type === 'phone' ? ['phone:' + s.phone] : [];
    let hit = false;
    for (const k of key) if (bombQueue.delete(k)) hit = true;
    return hit;
  }
  function applyInputs() {
    const G = app.G;
    for (const p of G.players) {
      if (p.cpu) continue;
      p.input.dir = p.alive ? dirForSlot(p.id) : null;
      if (bombForSlot(p.id)) p.input.bomb = true;
    }
    if (G.mode === 'battle') bombQueue.clear();
  }

  // ---------- olaylar ----------
  function onEvents() {
    const G = app.G;
    for (const e of G.events) {
      switch (e.type) {
        case 'place': sfx.place(); break;
        case 'boom': sfx.boom(); app.shake = 0.15; break;
        case 'pickup': sfx.pickup(); buzzSlot(e.id, 30); break;
        case 'die': sfx.die(); buzzSlot(e.id, [120, 60, 220]); break;
        case 'helmet': sfx.helmet(); buzzSlot(e.id, 60); break;
        case 'enemy': sfx.enemy(); app.fx.push({ x: e.x, y: e.y, text: String(e.points), t: 1 }); break;
        case 'doorOpen': sfx.door(); break;
        case 'clear': (e.boss ? sfx.win : sfx.clear)(); if (!app.fromGallery) store.set('bu-kayit', Math.min(TOTAL, Math.max(store.get('bu-kayit', 1), e.stage + 1))); break;
        case 'end': sfx.win(); break;
        case 'bossHit': sfx.bossHit(); app.shake = 0.3; break;
        case 'bossDown': sfx.bossDown(); app.shake = 1.2; break;
        case 'bossCharge': sfx.charge(); break;
        case 'slam': sfx.slam(); break;
        case 'spawn': sfx.spawn(); break;
        case 'over': sfx.over(); break;
        case 'roundEnd': sfx.round(); break;
        case 'nextRound': BU.setupBattle(G, battleSlots(), G.round + 1, app.seed, battleWorld(G.round + 1)); app.fx = []; break;
        case 'matchEnd': sfx.win(); break;
        case 'shrink': sfx.shrink(); break;
      }
    }
    G.events = [];
  }

  // ---------- telefon köprüsü (src/remote.js kullanır) ----------
  function assignPhones() {
    for (const [id, p] of phones) {
      const has = app.slots.findIndex((s) => s.type === 'phone' && s.phone === id);
      if (has >= 0) { p.slot = has; continue; }
      let i = app.slots.findIndex((s, j) => j > 0 && (s.type === 'cpu' || s.type === 'off'));
      if (i < 0) i = app.slots.findIndex((s) => s.type === 'cpu' || s.type === 'off');
      if (i >= 0) { app.slots[i] = { type: 'phone', phone: id }; p.slot = i; } else p.slot = -1;
    }
  }
  function buzzSlot(id, pattern) {
    for (const [pid, p] of phones) {
      const mine = app.G && app.G.mode === 'story' ? true : app.slots[id] && app.slots[id].phone === pid;
      if (mine && window.__buRemote) window.__buRemote.send(pid, { t: 'v', p: pattern });
    }
  }
  window.__bu.bridge = {
    join(id) {
      phones.set(id, { dir: null, slot: -1 });
      // Uyku vb. yüzünden kopup geri gelen telefon kendi oyuncusunu geri alır.
      const back = app.slots.findIndex((sl) => sl.type === 'cpu' && sl.was === id);
      if (back >= 0) {
        app.slots[back] = { type: 'phone', phone: id }; phones.get(id).slot = back;
        if (app.G && app.G.mode === 'battle') { const p = app.G.players.find((q) => q.id === back); if (p) { p.cpu = false; p.input.dir = null; } }
      } else if (app.screen === 'lobby') assignPhones();
      return this.info(id);
    },
    leave(id) {
      phones.delete(id);
      const i = app.slots.findIndex((s) => s.type === 'phone' && s.phone === id);
      if (i >= 0) {
        app.slots[i] = { type: 'cpu', was: id };
        if (app.G && app.G.mode === 'battle') { const p = app.G.players.find((q) => q.id === i); if (p) p.cpu = true; }
      }
    },
    input(id, m) {
      const ph = phones.get(id);
      if (!ph) return;
      audio();
      if (m.t === 'dir') {
        const d = BU.DIRS[m.d] ? m.d : null;
        const changed = d !== ph.dir;
        ph.dir = d;
        if (!playing() && d && changed) nav(d);
      } else if (m.t === 'b') {
        if (m.b === 'bomb' || m.b === 'ok') { if (playing()) bombQueue.add(app.G.mode === 'story' ? 'phone' : 'phone:' + id); else confirm(); }
        else if (m.b === 'pause') { if (inGame()) togglePause(); }
        else if (m.b === 'menu') { if (inGame()) togglePause(); else back(); }
      }
    },
    info(id) {
      const ph = phones.get(id);
      const story = app.G && app.G.mode === 'story';
      const slot = story ? 0 : ph ? ph.slot : -1;
      const p = app.G && slot >= 0 ? app.G.players.find((q) => q.id === slot) : null;
      return {
        t: 's', slot, color: slot >= 0 ? S.PLAYER_COLORS[slot].ui : '#95a2b9',
        label: app.screen === 'lobby' || inGame() ? (slot >= 0 ? 'OYUNCU ' + (slot + 1) : 'İZLEYİCİ') : 'MENÜ',
        screen: app.screen, playing: playing(), alive: p ? p.alive : true, paused: !!(app.G && app.G.paused),
      };
    },
  };

  // ---------- çizim: oyun ----------
  const sx = (x) => L.ax + x * L.T, sy = (y) => L.ay + y * L.T;
  function background(w) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, S.SKY[w] || '#1a1424'); g.addColorStop(1, '#07050a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // Görünüm denemesi: src/stil-deneme.js yüklüyse yalnız 1-1 bölümü o stille çizilir
  // (1-2 ile yan yana karşılaştırmak için). Seçilen stil sonra bütün bölümlere uygulanır.
  const ALT = window.BUS_ALT ? Object.assign(Object.create(S), window.BUS_ALT) : null;
  const sakin = (G) => !!ALT && !!G && G.mode === 'story' && G.stage === 1;
  function drawArena(G, t) {
    const SP = sakin(G) ? ALT : S;
    const w = G.world || 1, T = L.T;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const i = idx(x, y), v = G.grid[i], X = sx(x), Y = sy(y);
      if (v === WALL) {
        const edge = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1;
        const kind = G.wallKind ? G.wallKind[i] : 1;
        if (!edge) ctx.drawImage(SP.floor((x + y) & 1, w), X, Y, T, T);
        const img = edge ? SP.border(w, w === 2 ? x + y + Math.floor(t * 2) : x * 3 + y) : kind === 1 ? SP.pillar(w) : SP.extra(w, x + y * 2);
        ctx.drawImage(img, X, Y, T, T);
        continue;
      }
      ctx.drawImage(SP.floor((x + y) & 1, w), X, Y, T, T);
      if (G.warnT && G.warnT[i] > 0 && Math.floor(t * 12) % 2) { ctx.fillStyle = 'rgba(255,60,30,.45)'; ctx.fillRect(X, Y, T, T); }
      if (y > 0 && G.grid[idx(x, y - 1)] !== FLOOR) ctx.drawImage(SP.floorShadow(), X, Y, T, T);
      if (i === G.door && v === FLOOR) ctx.drawImage(SP.door(G.doorOpen, Math.floor(t * 4) % 2), X, Y, T, T);
      if (v === FLOOR && G.revealed[i] && G.itemAt[i] >= 0) {
        const bob = SP === ALT ? 0 : Math.sin(t * 5 + i) * T * 0.04;
        ctx.drawImage(SP.item(ITEMS[G.itemAt[i]], Math.floor(t * 5) % 2), X, Y + bob, T, T);
      }
    }
    for (let i = 0; i < BU.N; i++) {
      if (G.grid[i] !== CRATE) continue;
      const c = G.crumble[i], stage = c > 0 ? (c > RULES.crumbleTime / 2 ? 1 : 2) : 0;
      ctx.drawImage(SP.crate(stage, w), sx(i % COLS), sy(Math.floor(i / COLS)), T, T);
    }
    for (const b of G.bombs) {
      const f = b.t < 0.6 ? Math.floor(b.age * 16) % 3 : Math.floor(b.age * 6) % 3;
      ctx.drawImage(SP.bomb(f), sx(b.x), sy(b.y), T, T);
    }
    for (let i = 0; i < BU.N; i++) {
      if (G.flameT[i] <= 0) continue;
      const ft = G.flameT[i], ph = ft > 0.38 ? 0 : ft > 0.18 ? 1 : 2;
      ctx.drawImage(SP.flame(G.flameMask[i] || 16, ph), sx(i % COLS), sy(Math.floor(i / COLS)), T, T);
    }
    for (const e of G.enemies) {
      if (!e.alive && e.dying <= 0) continue;
      const fr = Math.floor(e.anim * 5) % 2;
      if (!e.alive && e.dying < 0.35 && Math.floor(e.dying * 20) % 2) continue;
      const img = !e.alive && Math.floor(e.dying * 12) % 2 ? SP.enemyFlash(e.kind, fr) : SP.enemy(e.kind, fr);
      ctx.drawImage(img, sx(e.x), sy(e.y), T, T);
    }
    const B = G.boss;
    if (B && !B.gone) {
      const fr = Math.floor(B.anim * (B.charging > 0 ? 12 : 5)) % 2;
      const X = sx(B.x) - T / 2, Y = sy(B.y) - T / 2;
      const flash = (B.inv > 0 && Math.floor(B.inv * 14) % 2) || (!B.alive && Math.floor(B.dying * 10) % 2);
      if (B.alive || B.dying > 0.25 || Math.floor(B.dying * 20) % 2) {
        const j = B.alive ? 0 : (Math.random() - 0.5) * T * 0.15;
        ctx.drawImage(flash ? SP.bossFlash(B.kind, fr) : SP.boss(B.kind, fr), X + j, Y, T * 2, T * 2);
      }
    }
    const ps = G.players.slice().sort((a, b) => a.y - b.y);
    for (const p of ps) {
      if (!p.alive && p.dying <= 0) continue;
      const fr = p.moving ? 1 + (Math.floor(p.walkT * 7) % 2) : 0;
      const X = sx(p.x), Y = sy(p.y) - T * 0.12;
      if (!p.alive) {
        const k = p.dying / RULES.deathTime;
        if (k < 0.3 && Math.floor(p.dying * 20) % 2) continue;
        ctx.save(); ctx.translate(X + T / 2, Y + T); ctx.rotate((1 - k) * 0.5); ctx.scale(1, 0.6 + k * 0.4);
        ctx.drawImage(Math.floor(p.dying * 14) % 2 ? SP.playerFlash(p.id, p.dir, 0) : SP.player(p.id, 'down', 0), -T / 2, -T, T, T);
        ctx.restore();
        continue;
      }
      if (p.inv > 0 && Math.floor(p.inv * 12) % 2) continue;
      if (p.helmet) { ctx.fillStyle = 'rgba(255,230,120,.28)'; ctx.beginPath(); ctx.arc(X + T / 2, Y + T * 0.55, T * 0.62, 0, Math.PI * 2); ctx.fill(); }
      ctx.drawImage(SP.player(p.id, p.dir, fr), X, Y, T, T);
    }
    for (const f of app.fx) text(f.text, sx(f.x) + T / 2, sy(f.y) + T * 0.2 - (1 - f.t) * T * 0.7, '#fff4c0', T * 0.42, 'center');
  }

  // Yan (yatay) ya da üst (dikey) bilgi alanı
  function hudBoxes() {
    if (!L.portrait) {
      const pw = L.ax, pad = Math.round(L.T * 0.35);
      return { left: { x: pad, y: L.ay, w: pw - pad * 2, h: L.ah }, right: { x: L.ax + L.aw + pad, y: L.ay, w: pw - pad * 2, h: L.ah } };
    }
    const pad = Math.round(L.T * 0.25);
    return { top: { x: L.ax, y: pad, w: L.aw, h: L.top - pad * 2 } };
  }
  function stat(icon, value, x, y, s) {
    if (icon) ctx.drawImage(icon, x, y - s / 2, s, s);
    text(String(value), x + s * 1.12, y, '#f2ece2', s * 0.72);
  }
  function hud(G, t) {
    const hb = hudBoxes(), T = L.T;
    if (G.mode === 'story') {
      const p = G.players[0], B = G.boss;
      const s = T * 0.9;
      if (hb.left) {
        const { x, y, w } = hb.left, cx = x + w / 2;
        panel(x, y, w, T * 6.4, T * 0.4);
        text('BÖLÜM', cx, y + T * 0.75, '#bfb6a8', T * 0.45, 'center');
        text(stageLabel(G.stage), cx, y + T * 1.6, '#ffb43a', T * 1.15, 'center');
        text(upper(worldName(G.world)), cx, y + T * 2.55, '#f2ece2', Math.min(T * 0.5, (w * 0.9) / Math.max(6, worldName(G.world).length) * 1.6), 'center');
        stat(S.helmetIcon(0), 'x' + Math.max(0, G.lives), cx - s * 1.1, y + T * 3.7, s);
        text(String(G.score).padStart(6, '0'), cx, y + T * 5.3, '#ffb43a', T * 0.62, 'center');
        panel(hb.right.x, hb.right.y, hb.right.w, T * (B && B.alive ? 6.4 : 3.6), T * 0.4);
        const rx = hb.right.x + hb.right.w / 2 - s * 1.1;
        stat(S.item('bomb', 0), p.bombs, rx, hb.right.y + T * 1.0, s);
        stat(S.item('fire', 0), p.fire, rx, hb.right.y + T * 2.3, s);
        if (B && B.alive) bossBar(G, t, hb.right.x + T * 0.4, hb.right.y + T * 4.2, hb.right.w - T * 0.8);
      } else {
        const { x, y, w, h } = hb.top;
        panel(x, y, w, h, T * 0.35);
        const cy = y + h * (B && B.alive ? 0.34 : 0.5), sz = Math.min(s, h * 0.42);
        text(stageLabel(G.stage), x + T * 0.4, cy, '#ffb43a', sz * 0.95);
        stat(S.helmetIcon(0), 'x' + Math.max(0, G.lives), x + w * 0.27, cy, sz);
        stat(S.item('bomb', 0), p.bombs, x + w * 0.47, cy, sz);
        stat(S.item('fire', 0), p.fire, x + w * 0.62, cy, sz);
        text(String(G.score).padStart(6, '0'), x + w - T * 0.4, cy, '#ffb43a', sz * 0.75, 'right');
        if (B && B.alive) bossBar(G, t, x + T * 0.4, y + h * 0.74, w - T * 0.8, true);
      }
    } else {
      const left = Math.max(0, Math.ceil(G.battleT));
      const warn = G.battleT <= 10 && Math.floor(t * 4) % 2;
      const label = G.battleT > 0 ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : 'DİKKAT';
      const col = warn || G.battleT <= 0 ? '#ff6a58' : '#f2ece2';
      const row = (p, x, y, s) => {
        ctx.globalAlpha = p.alive ? 1 : 0.35;
        ctx.drawImage(S.helmetIcon(p.id), x, y - s / 2, s, s);
        ctx.globalAlpha = 1;
        for (let k = 0; k < RULES.winsNeeded; k++) {
          ctx.beginPath(); ctx.arc(x + s * 1.5 + k * s * 0.62, y, s * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = k < p.wins ? S.PLAYER_COLORS[p.id].ui : 'rgba(255,255,255,.18)'; ctx.fill();
        }
      };
      if (hb.left) {
        const { x, y, w } = hb.left, s = T * 0.8;
        panel(x, y, w, T * (1.8 + G.players.length * 1.15), T * 0.4);
        text(label, x + w / 2, y + T * 0.9, col, T * 0.8, 'center');
        G.players.forEach((p, k) => row(p, x + T * 0.4, y + T * 2.2 + k * T * 1.15, s));
      } else {
        const { x, y, w, h } = hb.top, s = Math.min(T * 0.8, h * 0.5);
        panel(x, y, w, h, T * 0.35);
        text(label, x + w / 2, y + h / 2, col, s * 0.9, 'center');
        G.players.forEach((p, k) => row(p, k < 2 ? x + T * 0.3 + k * w * 0.2 : x + w * 0.6 + (k - 2) * w * 0.2, y + h / 2, s * 0.8));
      }
    }
  }
  function bossBar(G, t, x, y, w, compact) {
    const B = G.boss, T = L.T, h = T * 0.32;
    if (!compact) text(upper(G.stageName || 'PATRON'), x + w / 2, y - T * 0.6, '#ff8a70', Math.min(T * 0.48, w / Math.max(6, (G.stageName || '').length) * 1.7), 'center');
    panel(x, y, w, h, h / 2, 'rgba(0,0,0,.5)', null);
    const k = Math.max(0, B.hp) / B.maxHp;
    panel(x, y, Math.max(h, w * k), h, h / 2, B.inv > 0 && Math.floor(t * 16) % 2 ? '#fff6c0' : '#ff5a3a', null);
  }

  function banner(lines, cy = 0.5) {
    const T = L.T, sizes = lines.map((l) => ((l[2] || 8) >= 16 ? T * 0.95 : T * 0.55));
    const w = Math.max(...lines.map((l, i) => textW(l[0], sizes[i]))) + T * 1.4;
    const h = sizes.reduce((a, s) => a + s * 1.45, T * 0.6);
    const x = W / 2 - w / 2, y = L.ay + L.ah * cy - h / 2;
    panel(x, y, w, h, T * 0.45);
    let yy = y + T * 0.3;
    lines.forEach(([s, col], i) => { yy += sizes[i] * 0.725; text(s, W / 2, yy, col || '#f2ece2', sizes[i], 'center'); yy += sizes[i] * 0.725; });
  }

  function drawGame(t) {
    const G = app.G;
    if (sakin(G)) { ctx.fillStyle = ALT.bg || '#202020'; ctx.fillRect(0, 0, W, H); } else background(G.world || 1);
    ctx.save();
    if (app.shake > 0 && !sakin(G)) ctx.translate((Math.random() - 0.5) * L.T * 0.12, (Math.random() - 0.5) * L.T * 0.12);
    drawArena(G, t);
    ctx.restore();
    hud(G, t);
    const name = (id) => 'OYUNCU ' + (id + 1);
    if (G.phase === 'intro') {
      if (G.mode === 'story') {
        const first = (G.stage - 1) % 10 === 0;
        if (G.boss) banner([['PATRON', '#ff6a58', 16], [upper(G.stageName), '#ffb43a'], ['BÖLÜM ' + stageLabel(G.stage), '#bfb6a8']]);
        else if (first) banner([[G.world + '. DÜNYA', '#bfb6a8'], [upper(worldName(G.world)), '#ffb43a', 16], ['BÖLÜM ' + stageLabel(G.stage), '#f2ece2']]);
        else banner([['BÖLÜM ' + stageLabel(G.stage), '#ffb43a', 16]]);
      } else banner([['TUR ' + G.round, '#ffb43a', 16], [upper(worldName(G.world)), '#bfb6a8'], ['HAZIR OL!', '#f2ece2']]);
    } else if (G.phase === 'clear') {
      if (G.boss) banner([['PATRON YENİLDİ!', '#6ad86a', 16], ['+1 CAN', '#ffb43a']]);
      else banner([['YUKARI ÇIKTIN!', '#6ad86a', 16], ['+1000', '#ffb43a']]);
    } else if (G.phase === 'end') banner([['GÜNEŞE ÇIKTIN!', '#ffb43a', 16], ['50 KATIN HEPSİ BİTTİ', '#f2ece2'], ['SKOR ' + G.score, '#6ad86a'], ['ENTER: MENÜ', '#bfb6a8']]);
    else if (G.phase === 'over') banner([['OYUN BİTTİ', '#ff6a58', 16], ['SKOR ' + G.score, '#ffb43a'], ['ENTER: MENÜ', '#bfb6a8']]);
    else if (G.phase === 'roundEnd') banner([[G.winner >= 0 ? name(G.winner) + ' KAZANDI' : 'BERABERE', G.winner >= 0 ? S.PLAYER_COLORS[G.winner].ui : '#f2ece2', 16]]);
    else if (G.phase === 'matchEnd') banner([['ŞAMPİYON', '#ffb43a', 16], [name(G.champion), S.PLAYER_COLORS[G.champion].ui], ['ENTER: DEVAM', '#bfb6a8']]);
    if (G.mode === 'battle' && G.phase === 'play' && G.battleT <= 0 && G.battleT > -1.5) banner([['ALAN DARALIYOR!', '#ff6a58']], 0.55);
    if (G.paused) banner([['DURAKLATILDI', '#ffb43a', 16], [(app.pauseIndex === 0 ? '▶ ' : '   ') + 'DEVAM', app.pauseIndex === 0 ? '#ffb43a' : '#f2ece2'], [(app.pauseIndex === 1 ? '▶ ' : '   ') + 'ANA MENÜ', app.pauseIndex === 1 ? '#ffb43a' : '#f2ece2']]);
  }

  // ---------- çizim: menüler ----------
  function drawBackdrop(t, w = 1) {
    background(w);
    drawArena(app.deco, t);
    ctx.fillStyle = 'rgba(8,6,4,.62)'; ctx.fillRect(0, 0, W, H);
  }
  function menuList(items, index, x, y, gap, size) {
    items.forEach((label, i) => {
      const on = i === index, yy = y + i * gap;
      if (on) {
        const w = textW(label, size) + size * 3.6;
        panel(x - w / 2, yy - size * 0.78, w, size * 1.56, size * 0.78, 'rgba(240,160,40,.2)', 'rgba(240,160,40,.95)');
        ctx.drawImage(S.bomb(Math.floor(performance.now() / 120) % 3), x - w / 2 + size * 0.35, yy - size * 0.62, size * 1.2, size * 1.2);
      }
      text(label, x + (on ? size * 0.45 : 0), yy, on ? '#ffb43a' : '#f2ece2', size, 'center');
    });
  }
  function drawTitle(t) {
    drawBackdrop(t, 1);
    const T = L.T, cx = W / 2, top = L.ay;
    const bob = Math.sin(t * 2) * T * 0.08;
    text('BOMBA', cx, top + T * 1.5 + bob, '#ff6a1e', T * 1.9, 'center', '#120a06', 900);
    text('USTASI', cx, top + T * 3.0 + bob, '#ffb43a', T * 1.25, 'center', '#120a06', 900);
    text('Yer altından kaçış!', cx, top + T * 4.05, '#bfb6a8', T * 0.48, 'center');
    ctx.drawImage(S.player(0, 'down', Math.floor(t * 3) % 3), cx - T * 5.2, top + T * 1.2 + bob, T * 1.6, T * 1.6);
    ctx.drawImage(S.bomb(Math.floor(t * 6) % 3), cx + T * 3.7, top + T * 1.3, T * 1.4, T * 1.4);
    const items = MENU_TITLE();
    menuList(items.map((it) => it.label), app.menuIndex, cx, top + T * 5.4, T * 1.0, T * 0.6);
    text('K: TELEFONLA OYNA   ·   M: SES', cx, top + L.ah - T * 0.7, '#9a9286', T * 0.4, 'center');
  }
  function drawHelp(t) {
    drawBackdrop(t, 1);
    const T = L.T, w = Math.min(L.aw - T, T * 12), x = W / 2 - w / 2, y = L.ay + T * 0.5;
    panel(x, y, w, L.ah - T, T * 0.5);
    text('NASIL OYNANIR', W / 2, y + T * 0.8, '#ffb43a', T * 0.75, 'center');
    const lines = [
      ['Sakar madenci göçükte mahsur kaldı!', '#f2ece2'], ['Gevşek toprağı dinamitle patlat,', '#f2ece2'],
      ['yaratıkları kovala, merdiveni bul', '#f2ece2'], ['ve 50 kat yukarı, güneşe çık.', '#f2ece2'],
      ['OKLAR: yürü  ·  BOŞLUK: dinamit  ·  P: duraklat', '#bfb6a8'],
    ];
    lines.forEach(([s, c], i) => text(s, W / 2, y + T * (1.8 + i * 0.7 + (i === 4 ? 0.3 : 0)), c, T * 0.42, 'center', '#120e0c', 700));
    const it = [['bomb', '+1 dinamit'], ['fire', '+1 menzil'], ['speed', 'daha hızlı'], ['helmet', 'baret: bir kez korur']];
    it.forEach(([k, s], i) => {
      const cx = x + T * 0.7 + (i % 2) * w / 2, cy = y + T * 5.9 + Math.floor(i / 2) * T * 1.2;
      ctx.drawImage(S.item(k, 0), cx, cy - T * 0.45, T * 0.9, T * 0.9);
      text(s, cx + T * 1.1, cy, '#f2ece2', T * 0.42, 'left', '#120e0c', 700);
    });
    text('Her dünyanın sonunda bir patron var!', W / 2, y + T * 8.6, '#ff8a70', T * 0.42, 'center', '#120e0c', 700);
    text('Kapışma: 2. oyuncu WASD + F', W / 2, y + T * 9.4, '#bfb6a8', T * 0.38, 'center', '#120e0c', 700);
    text('ENTER: GERİ', W / 2, y + L.ah - T * 1.6, '#9a9286', T * 0.42, 'center');
  }
  function drawLobby(t) {
    drawBackdrop(t, app.map || 1);
    const T = L.T, w = Math.min(L.aw - T, T * 11), x = W / 2 - w / 2, top = L.ay;
    text('KAPIŞMA', W / 2, top + T * 0.9, '#ffb43a', T * 1.0, 'center');
    text('3 TUR ALAN KAZANIR', W / 2, top + T * 1.8, '#bfb6a8', T * 0.42, 'center');
    app.slots.forEach((s, i) => {
      const y = top + T * 2.5 + i * T * 1.25, on = app.lobbyIndex === i;
      panel(x, y, w, T * 1.05, T * 0.3, on ? 'rgba(240,160,40,.2)' : 'rgba(20,18,16,.85)', on ? 'rgba(240,160,40,.95)' : 'rgba(255,255,255,.12)');
      ctx.globalAlpha = s.type === 'off' ? 0.35 : 1;
      ctx.drawImage(S.player(i, 'down', 0), x + T * 0.2, y + T * 0.02, T, T);
      text('OYUNCU ' + (i + 1), x + T * 1.4, y + T * 0.53, S.PLAYER_COLORS[i].ui, T * 0.46);
      ctx.globalAlpha = 1;
      const lab = SLOT_LABEL[s.type];
      text((on && s.type !== 'phone' ? '◀ ' : '') + lab + (on && s.type !== 'phone' ? ' ▶' : ''), x + w - T * 0.35, y + T * 0.53, s.type === 'off' ? '#6e685e' : '#f2ece2', T * 0.44, 'right');
    });
    const onMap = app.lobbyIndex === 4, my = top + T * 7.6;
    panel(x, my, w, T * 0.95, T * 0.3, onMap ? 'rgba(240,160,40,.2)' : 'rgba(20,18,16,.85)', onMap ? 'rgba(240,160,40,.95)' : 'rgba(255,255,255,.12)');
    text('HARİTA', x + T * 0.4, my + T * 0.48, '#bfb6a8', T * 0.44);
    text((onMap ? '◀ ' : '') + (app.map ? upper(worldName(app.map)) : 'KARIŞIK') + (onMap ? ' ▶' : ''), x + w - T * 0.35, my + T * 0.48, '#f2ece2', T * 0.44, 'right');
    const ok = app.slots.filter((s) => s.type !== 'off').length >= 2, on = app.lobbyIndex === 5;
    menuList(['BAŞLA'], on ? 0 : -1, W / 2, top + T * 9.4, 0, T * 0.62);
    if (!ok) text('en az 2 oyuncu gerekli', W / 2, top + T * 10.2, '#ff8a70', T * 0.36, 'center');
    text('K: TELEFONLA KATIL  ·  2. KLAVYE: WASD + F  ·  ESC: GERİ', W / 2, top + L.ah - T * 0.6, '#9a9286', T * 0.36, 'center');
  }
  function drawLevels(t) {
    const n = app.levelSel, G = preview(n), T = L.T;
    if (sakin(G)) { ctx.fillStyle = ALT.bg || '#202020'; ctx.fillRect(0, 0, W, H); } else background(G.world);
    drawArena(G, t);
    const boss = !!G.boss, hb = hudBoxes();
    const chips = (x, y, w) => {
      const gap = w / 50;
      for (let k = 1; k <= TOTAL; k++) {
        ctx.fillStyle = k === n ? '#ffb43a' : k % 10 === 0 ? '#c8402a' : 'rgba(255,255,255,.22)';
        ctx.fillRect(x + (k - 1) * gap + Math.floor((k - 1) / 10) * 0, y, Math.max(2, gap * 0.7), k === n ? T * 0.3 : T * 0.18);
      }
    };
    if (hb.left) {
      const { x, y, w } = hb.left, cx = x + w / 2;
      panel(x, y, w, T * 6.8, T * 0.4);
      text('BÖLÜM', cx, y + T * 0.75, '#bfb6a8', T * 0.45, 'center');
      text('◀ ' + stageLabel(n) + ' ▶', cx, y + T * 1.65, '#ffb43a', T * 0.95, 'center');
      text(upper(worldName(G.world)), cx, y + T * 2.65, '#f2ece2', Math.min(T * 0.5, w / Math.max(6, worldName(G.world).length) * 1.6), 'center');
      if (boss) { text('PATRON', cx, y + T * 3.6, '#ff6a58', T * 0.5, 'center'); text(upper(G.stageName), cx, y + T * 4.3, '#ff8a70', Math.min(T * 0.45, w / Math.max(6, G.stageName.length) * 1.6), 'center'); }
      chips(x + T * 0.4, y + T * 5.4, w - T * 0.8);
      const r = hb.right;
      panel(r.x, r.y, r.w, T * 4.6, T * 0.4);
      const tips = [['◀ ▶', 'bölüm'], ['▲ ▼', 'dünya'], ['ENTER', 'oyna'], ['ESC', 'menü']];
      tips.forEach(([k, v], i) => { text(k, r.x + T * 0.4, r.y + T * (0.9 + i * 0.95), '#ffb43a', T * 0.45); text(v, r.x + r.w - T * 0.4, r.y + T * (0.9 + i * 0.95), '#f2ece2', T * 0.45, 'right', '#120e0c', 700); });
    } else {
      const { x, y, w, h } = hb.top;
      panel(x, y, w, h, T * 0.35);
      text('◀ ' + stageLabel(n) + ' ▶', x + T * 0.4, y + h * 0.36, '#ffb43a', h * 0.32);
      text(upper(worldName(G.world)) + (boss ? '  ·  PATRON' : ''), x + w - T * 0.4, y + h * 0.36, boss ? '#ff8a70' : '#f2ece2', h * 0.22, 'right');
      chips(x + T * 0.4, y + h * 0.72, w - T * 0.8);
      text('ENTER: OYNA', W / 2, L.ay + L.ah - T * 0.45, '#f2ece2', T * 0.42, 'center');
    }
  }

  function render(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const s = t / 1000;
    if (app.screen === 'title') drawTitle(s);
    else if (app.screen === 'help') drawHelp(s);
    else if (app.screen === 'lobby') drawLobby(s);
    else if (app.screen === 'levels') drawLevels(s);
    else if (app.G) drawGame(s);
  }

  // ---------- döngü ----------
  const STEP = 1 / 120;
  let last = performance.now(), acc = 0;
  function frame(t) {
    const dt = Math.min((t - last) / 1000, 0.1); last = t;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      if (inGame() && app.G) { applyInputs(); BU.update(app.G, STEP); onEvents(); }
    }
    app.fx = app.fx.filter((f) => (f.t -= dt) > 0);
    if (app.shake > 0) app.shake -= dt;
    render(t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => S.setSize(L.T));

  // ---------- sayfa düğmeleri ve dokunmatik kumanda ----------
  const $ = (id) => document.getElementById(id);
  function showButtons() {
    if ($('ses')) $('ses').textContent = 'Ses: ' + (muted ? 'Kapalı' : 'Açık');
  }
  if ($('ses')) $('ses').onclick = () => { audio(); muted = !muted; store.set('bu-ses', muted); showButtons(); };
  if ($('tamekran')) $('tamekran').onclick = () => {
    const el = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  };
  showButtons();

  // Yön haçı: tek parmak, merkeze göre yön; parmak kaydırılınca yön değişir.
  const pad = $('yonhaci');
  if (pad) {
    let pid = null;
    const setDir = (e) => {
      const r = pad.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const dead = r.width * 0.12;
      const d = Math.hypot(dx, dy) < dead ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const prev = lastOf(held.touch);
      held.touch = d ? [d] : [];
      pad.dataset.yon = d || '';
      if (d && d !== prev && !playing()) nav(d);
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); audio(); pid = e.pointerId; try { pad.setPointerCapture(pid); } catch { /* yok say */ } setDir(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === pid) setDir(e); });
    const up = (e) => { if (e.pointerId !== pid) return; pid = null; held.touch = []; pad.dataset.yon = ''; };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  }
  const bombBtn = $('bomba');
  if (bombBtn) bombBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); audio(); if (playing()) bombQueue.add('touch'); else confirm(); });
  const pauseBtn = $('duraklat');
  if (pauseBtn) pauseBtn.onclick = () => { if (inGame()) togglePause(); else back(); };

  // Testler ve geliştirme için.
  window.__bu.startStory = startStory; window.__bu.startBattle = startBattle; window.__bu.toLobby = toLobby; window.__bu.toTitle = toTitle; window.__bu.toLevels = toLevels;
  window.__bu.view = () => ({ w: canvas.width, h: canvas.height, tile: L.T, portrait: L.portrait });
})();
