/*
 * バーの別案（v3）だけで使う小さな動き
 * - スクロールしたらヘッダーに背景を付ける
 * - .reveal を、画面に入ったときにふわっと出す
 * - 動きを減らす設定なら、船は最初からサンフランシスコに着いている
 */
(function () {
  const header = document.getElementById('stickyHeader');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    const motion = document.querySelector('.ship__motion');
    if (motion) {
      motion.parentNode.setAttribute('transform', 'translate(336 78)');
      motion.remove();
    }
  }

  const els = document.querySelectorAll('.reveal');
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
