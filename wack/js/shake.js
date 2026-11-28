/*
 * 隠れ機能：SHAKE IT.
 * トップの看板カード（Wack da.vinch.）をすばやく3回タップ（＝スピークイージーの合図のノック）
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
  const SHAKE_THRESHOLD = 16; // 1回の振りとみなす加速度の変化（m/s²）

  const card = document.getElementById('brandLockup');
  if (!card) return;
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
        <p class="shk__count" aria-hidden="true"><b>0</b> / ${SHAKES_NEEDED}</p>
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
    const p = Math.min(1, count / SHAKES_NEEDED);
    fill.style.strokeDashoffset = String(1 - p);
    countEl.textContent = String(count);
  }

  function onMotion(e) {
    const a = e.accelerationIncludingGravity || e.acceleration;
    if (!a || a.x == null) return;
    gotEvent = true;
    if (last) {
      const d = Math.hypot(a.x - last.x, a.y - last.y, a.z - last.z);
      const now = performance.now();
      if (d > SHAKE_THRESHOLD && now - lastHit > 110) {
        lastHit = now;
        count++;
        setProgress();
        if (!reduced) {
          shaker.classList.remove('is-hit');
          void shaker.offsetWidth;
          shaker.classList.add('is-hit');
        }
        if (navigator.vibrate) navigator.vibrate(12);
        if (count >= SHAKES_NEEDED) done();
      }
    }
    last = { x: a.x, y: a.y, z: a.z };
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
      DM.requestPermission()
        .then((state) => {
          if (state === 'granted') listen();
          else { lead.hidden = true; hint.hidden = false; hint.innerHTML = window.wackI18n ? wackI18n.t('shk.denied', '動きへのアクセスが許可されませんでした。<br>設定から許可すると遊べます。') : '動きへのアクセスが許可されませんでした。<br>設定から許可すると遊べます。'; }
        })
        .catch(() => { lead.hidden = true; hint.hidden = false; });
    } else {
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
