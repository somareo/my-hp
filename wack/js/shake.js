/*
 * 隠れ機能：SHAKE IT
 * トップの看板カード（WACK DA. VINCI）を4回ノック → 中から3回ノックが返ってくる
 * → 今度は5回ノック → スマホをシェイカーのように振る → 割引クーポンが出る
 *
 * 金額・文言はここだけで変えられます（条件はお店と相談して決めてください）
 */
(function () {
  const COUPON = {
    amount: '¥1,000',
    label: 'OFF',
    note: 'スタッフにこの画面を見せてください',
    memo: '※金額・利用条件（1回限り・ご注文時 など）はお店と相談して決める'
  };
  const KNOCKS = 4; // 最初の合図のノック数（4回 → 返事3回 → 5回）
  const KNOCKS_2 = 5; // 返事のあとの合図のノック数
  const KNOCK_GAP = 900; // ノックとノックの間がこれより空くと、数え直し（ミリ秒）
  const REPLY_WAIT = 6000; // 返事のあと、2回目の4回を待つ時間（ミリ秒）
  const SHAKES_NEEDED = 10; // 何回振れば完成か
  // センサーの値が来ないとき（Android の Chrome で「モーション センサー」がオフなど）
  const SENSOR_JA = '揺れを読み取れませんでした。<br>Chrome の「サイトの設定」で<br>「モーション センサー」をオンにして、<br>ページを開き直してください。';
  // iPhone で「許可しない」を選んだとき。iPhone は一度断ると、ブラウザを終了するまで聞き直してくれない
  const DENIED_JA = '揺れを使う許可がオフになっています。<br>ブラウザを一度終了して開き直し、<br>もう一度ノックして「許可」を<br>押してください。';
  const SHAKE_THRESHOLD = 40; // 1回の振りとみなす揺れの強さ（重力を除いた加速度 m/s²）

  const card = document.getElementById('brandLockup');
  if (!card) return;

  /* ---------- 確認用（URLの最後に ?debug を付けると表示。確認が済んだら消す） ---------- */
  const DEBUG = /[?&]debug\b/.test(location.search);
  const dbgState = { taps: 0, perm: '-', events: 0, mode: '-', now: 0, max: 0 };
  let dbgBox = null;
  function dbg() {
    if (!dbgBox) return;
    const d = dbgState;
    dbgBox.querySelector('pre').textContent =
      `タップ   ${d.taps}\n許可     ${d.perm}\nセンサー ${d.events}回受信 (${d.mode})\n` +
      `強さ     今 ${d.now.toFixed(1)} / 最大 ${d.max.toFixed(1)}\n数えた   ${typeof count === 'number' ? count : 0}回（${SHAKE_THRESHOLD}以上で1回）`;
  }
  if (DEBUG) {
    dbgBox = document.createElement('div');
    dbgBox.className = 'shk-dbg';
    dbgBox.innerHTML = '<pre></pre><button type="button">開く</button>';
    document.body.appendChild(dbgBox);
    dbgBox.querySelector('button').addEventListener('click', () => open());
    setTimeout(dbg);
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- オーバーレイ ---------- */
  const root = document.createElement('div');
  root.className = 'shk';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'shk-title');
  // 液面の波（横に流して、揺れているように見せる）
  const wave = (y) => {
    let d = `M-64 ${y}`;
    for (let i = 0; i < 8; i++) d += i ? ' t16 0' : ' q8 -3 16 0';
    return d + ' L64 120 L-64 120Z';
  };
  root.innerHTML = `
    <div class="shk__panel">
      <button class="shk__close" type="button" aria-label="閉じる" data-i18n-aria="shk.close">×</button>

      <div class="shk__stage shk__stage--shake">
        <p class="shk__over" data-i18n="shk.over">合言葉は…</p>
        <h2 class="shk__title" id="shk-title">SHAKE IT</h2>
        <div class="shk__meter" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <circle class="shk__track" cx="60" cy="60" r="52" />
            <circle class="shk__fill" cx="60" cy="60" r="52" pathLength="1" />
          </svg>
          <svg class="shk__shaker" viewBox="0 0 64 120">
            <clipPath id="shk-body"><path d="M15 31h34l-6 82H21z" /></clipPath>
            <!-- 中のドリンク：上が琥珀、下が赤の2層。振るほど混ざって1色になる -->
            <g clip-path="url(#shk-body)">
              <g class="shk__liq">
                <path class="shk__wave shk__wave--top" d="${wave(54)}" />
                <path class="shk__wave shk__wave--low" d="${wave(80)}" />
                <path class="shk__wave shk__wave--mix" d="${wave(54)}" />
                <rect class="shk__ice" x="22" y="50" width="9" height="9" rx="1.5" />
                <rect class="shk__ice" x="33" y="53" width="8" height="8" rx="1.5" />
              </g>
            </g>
            <path d="M22 6h20v10H22z" />
            <path d="M18 16h28l-4 14H22z" />
            <path d="M14 30h36l-6 84H20z" />
          </svg>
        </div>
        <p class="shk__count" aria-hidden="true"><b>0</b></p>
        <p class="shk__lead" aria-live="polite" data-i18n="shk.lead">スマホをシェイカーのように<br>振ってください</p>
        <p class="shk__hint" hidden data-i18n="shk.hint">この仕掛けはスマホで遊べます。<br>スマホでこのページを開いてみてください。</p>
      </div>

      <div class="shk__stage shk__stage--coupon" hidden>
        <p class="shk__over" data-i18n="shk.cheers">乾杯</p>
        <p class="shk__amount"><span>${COUPON.amount}</span><small>${COUPON.label}</small></p>
        <p class="shk__note" data-i18n="shk.note">${COUPON.note}</p>
        <p class="shk__clock" aria-live="off"></p>
        <p class="shk__memo" data-i18n="shk.memo">${COUPON.memo}</p>
      </div>
    </div>`;
  document.body.appendChild(root);
  if (window.wackI18n) wackI18n.refresh();

  const $ = (s) => root.querySelector(s);
  const fill = $('.shk__fill');
  const shaker = $('.shk__shaker');
  const lead = $('.shk__lead');
  const hint = $('.shk__hint');
  const stageShake = $('.shk__stage--shake');
  const stageCoupon = $('.shk__stage--coupon');
  const clock = $('.shk__clock');
  const closeBtn = $('.shk__close');

  let count = 0;
  let listening = false;
  let gotEvent = false;
  let last = null;
  let lastHit = 0;
  let clockTimer = 0;
  let decayTimer = 0;

  const countEl = $('.shk__count b');
  function setProgress() {
    // 何回で完成かは見せない：振るほど少しずつ満ちていくが、最後まで満ちきらない
    const p = 1 - Math.pow(0.92, count);
    fill.style.strokeDashoffset = String(1 - p);
    countEl.textContent = String(count);
    shaker.style.setProperty('--mix', String(Math.min(1, count / SHAKES_NEEDED)));
  }

  // 振るたびに、中で泡が立つ
  const liq = $('.shk__liq');
  function bubbles() {
    for (let i = 0; i < 3; i++) {
      const b = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      b.setAttribute('class', 'shk__bub');
      b.setAttribute('cx', String(20 + Math.random() * 24));
      b.setAttribute('cy', String(100 + Math.random() * 10));
      b.setAttribute('r', String(0.9 + Math.random() * 1.1));
      b.style.animationDelay = `${i * 70}ms`;
      b.addEventListener('animationend', () => b.remove());
      liq.appendChild(b);
    }
  }

  // 揺れの強さ（重力を除いた加速度の大きさ）が一定を超えたら1回。
  // いったん弱まるまで次は数えない（1回振るごとに1カウント）
  let armed = true;
  function onMotion(e) {
    let m;
    dbgState.events++;
    const lin = e.acceleration;
    if (lin && lin.x != null) {
      m = Math.hypot(lin.x, lin.y || 0, lin.z || 0);
      dbgState.mode = 'acceleration';
    } else {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null) return;
      m = Math.abs(Math.hypot(g.x, g.y || 0, g.z || 0) - 9.81);
      dbgState.mode = '重力込み';
    }
    gotEvent = true;
    dbgState.now = m;
    if (m > dbgState.max) dbgState.max = m;
    dbg();
    const now = performance.now();
    if (m < SHAKE_THRESHOLD * 0.45) armed = true;
    if (armed && m > SHAKE_THRESHOLD && now - lastHit > 140) {
      armed = false;
      {
        lastHit = now;
        count++;
        setProgress();
        dbg();
        if (!reduced) {
          shaker.classList.remove('is-hit');
          void shaker.offsetWidth;
          shaker.classList.add('is-hit');
          bubbles();
        }
        if (navigator.vibrate) navigator.vibrate(12);
        if (count >= SHAKES_NEEDED) done();
      }
    }
  }

  function listen() {
    if (listening) return;
    listening = true;
    window.addEventListener('devicemotion', onMotion);
    // 振るのをやめると、ゲージが少しずつ戻る
    decayTimer = setInterval(() => {
      if (count > 0 && count < SHAKES_NEEDED && performance.now() - lastHit > 2500) {
        count = Math.max(0, count - 1);
        setProgress();
      }
    }, 400);
    // センサーが無い（PCなど）ときは案内を出す
    setTimeout(() => {
      if (!gotEvent && !root.hidden && stageCoupon.hidden) {
        lead.hidden = true;
        hint.hidden = false;
        // スマホなのにセンサーの値が来ないとき（設定でオフなど）
        if (window.matchMedia('(hover: none)').matches) {
          hint.innerHTML = window.wackI18n ? wackI18n.t('shk.nosensor', SENSOR_JA) : SENSOR_JA;
        }
      }
    }, 1500);
  }

  function stop() {
    listening = false;
    window.removeEventListener('devicemotion', onMotion);
    clearInterval(decayTimer);
  }

  function tick() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    clock.textContent = `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}  ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  function done() {
    stop();
    if (navigator.vibrate) navigator.vibrate([40, 60, 120]);
    stageShake.hidden = true;
    stageCoupon.hidden = false;
    root.classList.add('is-poured');
    tick();
    clockTimer = setInterval(tick, 1000);
    closeBtn.focus({ preventScroll: true });
  }

  function open() {
    count = 0;
    last = null;
    dbgState.events = 0; dbgState.max = 0; dbgState.now = 0;
    gotEvent = false;
    setProgress();
    lead.hidden = false;
    hint.hidden = true;
    stageShake.hidden = false;
    stageCoupon.hidden = true;
    root.classList.remove('is-poured');
    root.hidden = false;
    document.documentElement.classList.add('shk-open');
    closeBtn.focus({ preventScroll: true });

    // iPhone（iOS 13以降）はタップの中で許可を求める必要がある
    const DM = window.DeviceMotionEvent;
    if (DM && typeof DM.requestPermission === 'function') {
      dbgState.perm = '確認中'; dbg();
      DM.requestPermission()
        .then((state) => {
          dbgState.perm = state; dbg();
          if (state === 'granted') listen();
          else { lead.hidden = true; hint.hidden = false; hint.innerHTML = window.wackI18n ? wackI18n.t('shk.denied', DENIED_JA) : DENIED_JA; }
        })
        .catch((err) => { dbgState.perm = 'エラー: ' + (err && err.message); dbg(); lead.hidden = true; hint.hidden = false; });
    } else {
      dbgState.perm = DM ? '不要' : 'センサー非対応'; dbg();
      listen();
    }
  }

  function close() {
    stop();
    clearInterval(clockTimer);
    root.hidden = true;
    document.documentElement.classList.remove('shk-open');
  }

  closeBtn.addEventListener('click', close);
  root.addEventListener('click', (e) => e.target === root && close());
  document.addEventListener('keydown', (e) => !root.hidden && e.key === 'Escape' && close());

  /* ---------- ノック：4回叩く → 3回返ってくる → 5回叩く ---------- */
  // コンコンという音（音声ファイルは使わず、その場で作る。iPhone のマナーモード中は鳴らない）
  let ac = null;
  function knockSound(vol) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(190, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g).connect(ac.destination);
      o.start(t); o.stop(t + 0.16);
      // 木を叩いたときの「カッ」
      const n = ac.createBufferSource();
      const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.03), ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      n.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 1.2;
      const ng = ac.createGain(); ng.gain.value = vol * 0.5;
      n.connect(f).connect(ng).connect(ac.destination);
      n.start(t);
    } catch (e) { /* 音が出せなくても動く */ }
  }
  function bump(cls) {
    if (reduced) return;
    card.classList.remove('is-knocked', 'is-answer');
    void card.offsetWidth;
    card.classList.add(cls);
  }

  let phase = 0; // 0:1回目の4回を待つ / 1:返事中 / 2:2回目の4回を待つ
  let taps = 0;
  let lastTap = 0;
  let waitTimer = 0;
  function reset() { phase = 0; taps = 0; clearTimeout(waitTimer); }

  function reply() {
    phase = 1;
    // 少し間をおいて、中から「コン、コン、コン」
    [650, 1000, 1350].forEach((ms) => setTimeout(() => {
      knockSound(0.9);
      bump('is-answer');
      if (navigator.vibrate) navigator.vibrate(30);
    }, ms));
    setTimeout(() => {
      phase = 2; taps = 0;
      waitTimer = setTimeout(reset, REPLY_WAIT);
    }, 1600);
  }

  card.addEventListener('click', () => {
    if (phase === 1) return; // 返事を聞いている間は数えない
    const now = Date.now();
    if (now - lastTap > KNOCK_GAP) taps = 0;
    lastTap = now;
    taps++;
    dbgState.taps = (phase === 2 ? KNOCKS : 0) + taps; dbg();
    knockSound(0.35);
    bump('is-knocked');
    if (taps < (phase === 2 ? KNOCKS_2 : KNOCKS)) return;
    if (phase === 0) { taps = 0; reply(); return; }
    reset();
    open(); // タップの中で呼ぶ（iPhone の許可はタップの中でしか聞けない）
  });
})();
