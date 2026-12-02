/*
 * バーの別案（v3）だけで使う小さな動き
 * - スクロールしたらヘッダーに背景を付ける
 * - .reveal を、画面に入ったときにふわっと出す
 * - 今お店が開いているかを、日本時間で表示する（20:00〜翌4:00、水曜定休）
 */
(function () {
  const header = document.getElementById('stickyHeader');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 営業中かどうか ---------- */
  const status = document.querySelector('[data-status]');
  const WED = 3;
  const TEXT = {
    ja: { label: '本日', open: '営業中　朝4時まで', soon: '20時から', closedWed: '定休日　木曜20時から' },
    en: { label: 'Tonight', open: 'Open until 4 a.m.', soon: 'Opens at 8 p.m.', closedWed: 'Closed · back Thursday 8 p.m.' },
  };
  function nowInJapan() {
    const d = new Date(Date.now() + 9 * 3600 * 1000); // UTC+9 にずらして UTC の値で読む
    return { day: d.getUTCDay(), hour: d.getUTCHours() };
  }
  function renderStatus() {
    if (!status) return;
    const { day, hour } = nowInJapan();
    const yesterday = (day + 6) % 7;
    const open = (hour >= 20 && day !== WED) || (hour < 4 && yesterday !== WED);
    const t = TEXT[document.documentElement.lang === 'en' ? 'en' : 'ja'];
    let msg = open ? t.open : t.soon;
    if (!open && day === WED && hour >= 4) msg = t.closedWed;
    status.classList.toggle('is-open', open);
    status.querySelector('.status__label').textContent = t.label;
    status.querySelector('.status__text').textContent = msg;
  }
  renderStatus();
  document.addEventListener('wack:lang', renderStatus);
  setInterval(renderStatus, 60 * 1000);

  /* ---------- 表示演出 ---------- */
  const els = document.querySelectorAll('.reveal');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  els.forEach((el) => io.observe(el));
})();
