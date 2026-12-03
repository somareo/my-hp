/*
 * 入口の扉（v5）
 * - 扉を2回タップ（ノック）すると、観音開きの扉が奥へ開いてサイトに入る
 * - 1回目は扉が小さく揺れるだけ（案内の文字は出さない）。間が空きすぎたら数え直し
 * - キーボードでは Enter / Space 1回で開く
 * - ノックの音と、扉が開く音（きしみ・金具・うなり）をその場で合成して鳴らす
 */
(function () {
  const gate = document.getElementById('gate');
  if (!gate) return;
  const hit = gate.querySelector('.gate__hit');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WINDOW = 1600; // 2回目のノックを待つ時間（ミリ秒）
  let lastTap = 0;
  let opened = false;
  let resetTimer;

  /* ---------- 音（Web Audio で、その場で合成する。音源ファイルなし） ----------
   * ノック：木を叩く低い「コン」
   * 開く：金具の「カチャ」→ 重い扉のきしみ「ギィィ」＋ 低い風圧のうなり
   * iPhone はマナーモード（消音スイッチ）だと鳴らない
   */
  let ctx = null;
  function audio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // すべての音をまとめて、割れないように軽くリミッターをかける
  const masters = new WeakMap();
  function master(c) {
    if (masters.has(c)) return masters.get(c);
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = 0.002; comp.release.value = 0.15;
    const g = c.createGain(); g.gain.value = 0.8;
    comp.connect(g).connect(c.destination);
    masters.set(c, comp);
    return comp;
  }
  function noiseBuffer(c, sec, brown) {
    const n = Math.floor(c.sampleRate * sec), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }
  function env(c, t, peak, attack, decay) {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  }
  // 木の扉を叩く「コン」
  function knock(c, t, vol = 1) {
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 0.12);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 230; bp.Q.value = 1.4;
    const g1 = env(c, t, 0.9 * vol, 0.002, 0.09);
    src.connect(bp).connect(g1).connect(master(c)); src.start(t); src.stop(t + 0.13);
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    const g2 = env(c, t, 0.7 * vol, 0.002, 0.14);
    o.connect(g2).connect(master(c)); o.start(t); o.stop(t + 0.17);
  }
  // 金具の「カチャ」
  function latch(c, t) {
    knock(c, t, 0.55);
    [1900, 2870, 4100].forEach((f, i) => {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const g = env(c, t + 0.012 * i, 0.06 / (i + 1), 0.001, 0.12);
      o.connect(g).connect(master(c)); o.start(t); o.stop(t + 0.2);
    });
  }
  // 蝶番のきしみ：引っかかっては滑る細かいパルスを、共鳴するフィルターに通す
  function creak(c, t, sec) {
    const sr = c.sampleRate, n = Math.floor(sr * sec), buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
    let phase = 0, wob = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n;
      wob += (Math.random() - 0.5) * 0.002; wob *= 0.999;
      const rate = 55 + 140 * Math.sin(x * Math.PI * 0.9) * (0.8 + 0.4 * Math.sin(x * 23)) + wob * 900; // パルスの間隔がゆらぐ
      phase += Math.max(20, rate) / sr;
      if (phase >= 1) { phase -= 1; d[i] = 0.6 + Math.random() * 0.4; }
    }
    const src = c.createBufferSource(); src.buffer = buf;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.5, t + 0.15);
    out.gain.setValueAtTime(0.5, t + sec * 0.6);
    out.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    [[520, 7], [1180, 9], [2300, 6]].forEach(([f, q]) => {
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      bp.frequency.setValueAtTime(f, t); bp.frequency.linearRampToValueAtTime(f * 0.86, t + sec);
      src.connect(bp).connect(out);
    });
    out.connect(master(c)); src.start(t); src.stop(t + sec);
  }
  // 重い扉が動く低いうなりと、奥からの空気
  function rumble(c, t, sec) {
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c, sec, true);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9, t + sec * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    src.connect(lp).connect(g).connect(master(c)); src.start(t); src.stop(t + sec);
    const air = c.createBufferSource(); air.buffer = noiseBuffer(c, sec);
    const hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 700; hp.Q.value = 0.6;
    const ga = c.createGain();
    ga.gain.setValueAtTime(0.0001, t + sec * 0.3);
    ga.gain.exponentialRampToValueAtTime(0.09, t + sec * 0.75);
    ga.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    air.connect(hp).connect(ga).connect(master(c)); air.start(t); air.stop(t + sec);
  }
  function playKnock() { const c = audio(); if (c) knock(c, c.currentTime + 0.01, 2.2); }
  function playOpen() {
    const c = audio(); if (!c) return;
    const t = c.currentTime + 0.01;
    knock(c, t, 2.2);
    latch(c, t + 0.28);
    creak(c, t + 0.42, 1.7);
    rumble(c, t + 0.4, 2.1);
  }

  function open() {
    if (opened) return;
    opened = true;
    gate.classList.remove('is-knocked');
    gate.classList.add('is-open');
    try { playOpen(); } catch (err) { /* 音が出せない環境では無音のまま */ }
    if (navigator.vibrate) navigator.vibrate([12, 60, 12]);
    const finish = () => {
      document.documentElement.classList.remove('is-gated');
      gate.classList.add("is-gone");
      setTimeout(() => gate.remove(), 800);
      // 扉の奥のトップ写真を、開いたタイミングでもう一度ふわっと出す
      const photo = document.querySelector('.hero__photo');
      if (photo) { photo.style.animation = 'none'; void photo.offsetWidth; photo.style.animation = ''; }
    };
    setTimeout(finish, reduced ? 450 : 2150);
  }

  hit.addEventListener('click', (e) => {
    if (opened) return;
    // キーボード（detail が 0）は1回で開く
    if (e.detail === 0) { open(); return; }
    const now = performance.now();
    if (now - lastTap < WINDOW) { open(); return; }
    lastTap = now;
    gate.classList.remove('is-knocked'); void gate.offsetWidth; gate.classList.add('is-knocked');
    if (navigator.vibrate) navigator.vibrate(10);
    try { playKnock(); } catch (err) { /* 無音のまま */ }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { lastTap = 0; }, WINDOW);
  });

})();
