/*
 * 隠れ機能：SHAKE IT.
 * トップの看板カード（WACK DA. VINCI）をすばやく3回タップ（＝スピークイージーの合図のノック）
 * → スマホをシェイカーのように振る → 割引クーポンが出る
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
  const KNOCKS = 3; // 何回ノックで開くか
  const KNOCK_WINDOW = 1200; // ノックの受付時間（ミリ秒）
  const SHAKES_NEEDED = 10; // 何回振れば完成か（本番は100回などに増やす予定）
  const SENSOR_JA = '揺れを読み取れませんでした。<br>ブラウザの設定で「モーションと画面の向き」を<br>オンにしてから、ページを開き直してください。';
  const SHAKE_THRESHOLD = 75; // 1回の振りとみなす揺れの強さ（重力を除いた加速度 m/s²）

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
  root.innerHTML = `
    <div class="shk__panel">
      <button class="shk__close" type="button" aria-label="閉じる" data-i18n-aria="shk.close">×</button>

      <div class="shk__stage shk__stage--shake">
        <p class="shk__over" data-i18n="shk.over">合言葉は…</p>
        <h2 class="shk__title" id="shk-title">SHAKE IT.</h2>
        <div class="shk__meter" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <circle class="shk__track" cx="60" cy="60" r="52" />
            <circle class="shk__fill" cx="60" cy="60" r="52" pathLength="1" />
          </svg>
          <svg class="shk__shaker" viewBox="0 0 64 120">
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
        <p class="shk__over" data-i18n="shk.cheers">乾杯。</p>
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
          else { lead.hidden = true; hint.hidden = false; hint.innerHTML = window.wackI18n ? wackI18n.t('shk.denied', '動きへのアクセスが許可されませんでした。<br>設定から許可すると遊べます。') : '動きへのアクセスが許可されませんでした。<br>設定から許可すると遊べます。'; }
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

  /* ---------- ノック：看板カードをすばやく3回タップ ---------- */
  let knocks = [];
  card.addEventListener('click', () => {
    const now = Date.now();
    knocks = knocks.filter((t) => now - t < KNOCK_WINDOW);
    knocks.push(now);
    dbgState.taps++; dbg();
    if (!reduced) {
      card.classList.remove('is-knocked');
      void card.offsetWidth;
      card.classList.add('is-knocked');
    }
    if (knocks.length >= KNOCKS) {
      knocks = [];
      open();
    }
  });
})();
