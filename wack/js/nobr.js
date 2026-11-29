/*
 * 文の最後の行が「い。」「テル」のように1〜2文字だけにならないようにする
 * - 文末の4文字ほど（カタカナ・英字の単語は単語ごと）を、途中で折り返さない <span> でつなぐ
 * - 本文は普通の折り返しのまま。iPhone（Safari / Chrome）でも同じように効く
 * - 言語の切り替えやメニューの描き直しのあとは、もう一度 wackNoBreak() を呼ぶ
 */
(function () {
  const SEL = 'p, li, dd, h1, h2, h3, blockquote, figcaption, .note, .genre-head span';
  const SKIP = '.brand-name, .shk__amount, .shk__title, .shk__clock, [aria-hidden="true"]';
  const PUNCT = /[。、．，.,！？!?」』）)…〜：:]/;
  const JP = /[぀-ヿ一-鿿]/;
  const kind = (c) => (/[゠-ヿ]/.test(c) ? 'kana' : /[A-Za-z0-9'’]/.test(c) ? 'latin' : '');
  const MAX = 12; // これより長くつなぐと、狭い画面ではみ出すので諦める

  function tail(chars) {
    let i = chars.length;
    while (i > 0 && PUNCT.test(chars[i - 1])) i--;
    if (!chars.slice(0, i).some((c) => JP.test(c))) {
      // 英語：最後の2単語
      let words = 0;
      while (i > 0) {
        if (/\s/.test(chars[i - 1])) { if (++words === 2) break; }
        i--;
      }
      return i;
    }
    // 日本語：句読点を除いて4文字
    let core = 0;
    while (i > 0 && core < 4) {
      i--;
      if (!PUNCT.test(chars[i]) && !/\s/.test(chars[i])) core++;
    }
    // カタカナ・英字の単語の途中なら、単語の頭まで広げる
    const k = kind(chars[i]);
    if (k) while (i > 0 && kind(chars[i - 1]) === k) i--;
    return i;
  }

  function apply(el) {
    if (el.querySelector('.nobr')) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last = null;
    let n;
    while ((n = walker.nextNode())) if (n.textContent.trim()) last = n;
    if (!last) return;
    const text = last.textContent;
    const end = text.replace(/\s+$/, '');
    const chars = Array.from(end);
    if (chars.length < 3) return;
    const i = tail(chars);
    if (chars.length - i > MAX || chars.length - i < 2) return;
    const span = document.createElement('span');
    span.className = 'nobr';
    span.style.whiteSpace = 'nowrap';
    span.textContent = chars.slice(i).join('') + text.slice(end.length);
    last.textContent = chars.slice(0, i).join('');
    last.after(span);
  }

  window.wackNoBreak = function (root) {
    (root || document).querySelectorAll(SEL).forEach((el) => {
      if (el.closest(SKIP) || el.querySelector('p, li, dd, h1, h2, h3, blockquote')) return;
      apply(el);
    });
  };

  const run = () => window.wackNoBreak();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  // 言語を切り替えると文章が入れ替わるので、つなぎ直す
  document.addEventListener('wack:lang', () => setTimeout(run));
})();
