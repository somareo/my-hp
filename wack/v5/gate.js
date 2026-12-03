/*
 * 入口の扉（v5）
 * - 扉を2回タップ（ノック）すると、観音開きの扉が奥へ開いてサイトに入る
 * - 1回目は扉が小さく揺れるだけ（案内の文字は出さない）。間が空きすぎたら数え直し
 * - キーボードでは Enter / Space 1回で開く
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

  function open() {
    if (opened) return;
    opened = true;
    gate.classList.remove('is-knocked');
    gate.classList.add('is-open');
    if (navigator.vibrate) navigator.vibrate([12, 60, 12]);
    const finish = () => {
      document.body.classList.remove('is-gated');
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
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { lastTap = 0; }, WINDOW);
  });

})();
