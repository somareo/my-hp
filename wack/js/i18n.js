/*
 * 日本語 / English の切り替え
 * - 日本語は HTML に書いてあるものをそのまま使い、英語だけをここに持つ
 * - 訳したい要素に data-i18n="key"（中身）/ data-i18n-alt / data-i18n-aria / data-i18n-title を付ける
 * - 選んだ言語は保存。初めての人は、日本語以外のブラウザなら英語で表示
 * - ?lang=en / ?lang=ja でも指定できる
 */
(function () {
  const EN = {
    /* <head> */
    'meta.title.index': 'WACK DA. VINCI | Cocktail Bar in Akita-machi, Tokushima (open until 4 a.m.)',
    'meta.desc.index': 'WACK DA. VINCI is a cocktail bar in Akita-machi, Tokushima. Cocktails that mix Japanese and Western ingredients, plus pasta, pizza and more. 8 p.m. – 4 a.m., closed Wednesdays.',
    'meta.title.drink': 'Drinks Menu | WACK DA. VINCI',
    'meta.desc.drink': 'Drink menu',

    /* 共通 */
    'aria.header': 'Page navigation',
    'aria.toTop': 'Back to top',
    'aria.sectionNav': 'Section navigation',
    'aria.menuOpen': 'Open menu',
    'aria.menuClose': 'Close menu',
    'aria.lang': 'Language',

    /* トップ */
    'aria.hero': 'Hero',
    'hero.tag': 'Akita-machi, Tokushima　8 p.m. – 4 a.m.',
    'aria.intro': 'Intro',
    'intro.headline': 'A cocktail bar in Akita‑machi, open until 4 a.m.',
    'intro.lead': 'In 1860, a group of samurai crossed the Pacific as Japan’s first envoys to America. Back then, America was in the golden age of the cocktail. We started from a simple question: what if they had stopped by a bar over there? So we mix Japanese and Western ingredients. Come for a quiet drink on your own, or stay late and talk.',
    /* バーの別案（v2）だけの見出し */
    'v2.intro.headline': 'In Akita‑machi, the night runs until morning',
    'v2.story1.h': 'A Prohibition‑era night, in Tokushima',
    'v2.story2.h': 'The counter for one, upstairs for long talks',
    'v2.story3.h': 'A warm plate beside your glass',
    'v2.story3.p': 'Cocktails made with fresh fruit, a few fun-to-watch ones, and alcohol-free mocktails. For food, there’s pasta, pizza and desserts. Stop by for a late dinner, or something to end the night.',
    'kitchen.note': 'Takoyaki delivery is available too',
    /* バーの別案（v3）だけの文 */
    'v3.room1.h': 'Another night, behind the door',
    /* バーの別案（v5）：入口の扉 */
    'v5.gate.hint': 'Tap twice to open the door',
    'v5.gate.again': 'Once more',
    'aria.gate': 'Open the door and enter',
    'story1.alt': 'The blue-lit counter on the first floor',
    'story1.h': 'Modeled on the speakeasies of Prohibition',
    'story1.p': 'From 1920 to 1933, alcohol was banned in America, and bars ran in secret with no sign out front. People called them speakeasies. We borrowed that feel and opened in December 2022. Drop in after work, or as your second or third stop.',
    'story2.alt': 'Sofa seats on the second floor',
    'story2.h': 'Counter downstairs, sofas upstairs',
    'story2.p': 'The entrance is finished in softly reflective black walls and steel plate. The counter downstairs is easy to sit at on your own. Upstairs there are leather sofas, for when you want to sit and talk for a while.',
    'story3.alt': 'Cocktails and food',
    'story3.h': 'You can have a proper meal, too',
    'story3.p': 'Cocktails made with fresh fruit, a few fun-to-watch ones, and alcohol-free mocktails. For food, there’s pasta, pizza and desserts. Good for a late dinner, or something to finish the night.',
    'aria.drinks': 'Drinks',
    'drinks.more.aria': 'See the full drink menu',
    'drinks.more': 'View Menu',
    'aria.classics': 'Classic cocktails',
    'classics.sub': 'The classics, any time',
    'classics.martini.ja': '',
    'classics.martini.desc': 'Gin, dry vermouth, olive',
    'classics.manhattan.ja': '',
    'classics.manhattan.desc': 'Rye whiskey, sweet vermouth, bitters, cherry',
    'classics.tonic.ja': '',
    'classics.tonic.desc': 'Gin, tonic water, lime',
    'drinks.sub': 'Our own cocktails, plus seasonal fruit cocktails',
    'drinks.ig.sub': 'From fresh-fruit cocktails to the classics',
    'drinks.ig': 'More of our cocktails on Instagram',
    'drinks.ig.aria': 'See more cocktails on Instagram',
    'card1.alt': 'House cocktail',
    'card2.alt': 'Seasonal fruit cocktail',
    'card3.alt': 'A fun-to-watch cocktail',
    'card4.alt': 'Mocktail (alcohol-free)',
    'aria.prev': 'Previous',
    'aria.next': 'Next',
    'aria.dots': 'Slide position',
    'aria.info': 'Information',
    'info.sub': 'Location and hours',
    'info.map': 'Map to WACK DA. VINCI',
    'info.address': '11-2 Ryogokubashi, Tokushima City, Tokushima (Akita-machi)',
    'info.hours': '8 p.m. – 4 a.m.　Closed Wednesdays',
    'info.note': 'You can still come in after midnight.',
    'info.ig': 'Instagram',
    'aria.footer': 'Footer',

    /* ドリンク */
    'aria.pageNav': 'Page navigation',
    'aria.filter': 'Filter by category',
    'aria.category': 'Category',
    'aria.menuList': 'Drink menu',
    'drink.back': 'Back to Top',
    'drink.all': 'All',
    'drink.status': '{g} · {n} items',
    'drink.updated': ' · as of {d}',

    /* 隠れ機能（shake.js） */
    'shk.close': 'Close',
    'shk.over': 'The password is…',
    'shk.lead': 'Shake your phone<br>like a cocktail shaker',
    'shk.hint': 'This one only works on a phone.<br>Open this page on your smartphone.',
    'shk.nosensor': 'Couldn’t read any motion.<br>In Chrome’s Site settings, turn on<br>Motion sensors, then reload the page.',
    'shk.denied': 'Motion access is turned off.<br>Quit your browser, open this page again,<br>knock again and tap Allow.',
    'shk.cheers': 'Cheers',
    'shk.note': 'Show this screen to our staff',
    'shk.memo': '* Amount and terms (once per guest, with an order, etc.) to be set by the bar'
  };

  const KEY = 'wack-lang';
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* 保存できなくても動く */ } }
  };
  const fromQuery = new URLSearchParams(location.search).get('lang');
  let lang = fromQuery === 'en' || fromQuery === 'ja' ? fromQuery
    : store.get() || ((navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en');

  // 日本語は最初の HTML から覚えておく
  const ATTRS = [['i18n', null], ['i18nAlt', 'alt'], ['i18nAria', 'aria-label'], ['i18nTitle', 'title']];
  const JA = new Map();
  function remember(el, prop, attr) {
    const k = el.dataset[prop];
    if (!JA.has(prop + ':' + k)) JA.set(prop + ':' + k, attr ? el.getAttribute(attr) : el.innerHTML);
  }

  function t(key, ja) { return lang === 'en' && EN[key] != null ? EN[key] : ja; }

  function apply() {
    document.documentElement.lang = lang;
    ATTRS.forEach(([prop, attr]) => {
      document.querySelectorAll(`[data-${prop.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}]`).forEach((el) => {
        remember(el, prop, attr);
        const k = el.dataset[prop];
        const v = lang === 'en' && EN[k] != null ? EN[k] : JA.get(prop + ':' + k);
        if (attr) el.setAttribute(attr, v); else el.innerHTML = v;
      });
    });
    // <title> と description
    const page = document.body.dataset.page || 'index';
    if (!JA.has('title')) JA.set('title', document.title);
    const desc = document.querySelector('meta[name="description"]');
    if (desc && !JA.has('desc')) JA.set('desc', desc.content);
    document.title = t('meta.title.' + page, JA.get('title'));
    if (desc) desc.content = t('meta.desc.' + page, JA.get('desc'));
    // 切り替えボタン
    document.querySelectorAll('[data-lang-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.langBtn === lang)));
    document.dispatchEvent(new CustomEvent('wack:lang', { detail: lang }));
  }

  function set(next) {
    if (next === lang) return;
    lang = next;
    store.set(lang);
    apply();
  }

  // 切り替えボタン（JA | EN）をヘッダーに置く
  function mountSwitch() {
    const header = document.querySelector('.sticky-header');
    if (!header || header.querySelector('.lang')) return;
    const box = document.createElement('div');
    box.className = 'lang';
    box.setAttribute('role', 'group');
    box.dataset.i18nAria = 'aria.lang';
    box.setAttribute('aria-label', '言語');
    box.innerHTML = '<button type="button" data-lang-btn="ja" lang="ja">JA</button><span aria-hidden="true">/</span><button type="button" data-lang-btn="en" lang="en">EN</button>';
    const before = header.querySelector('.nav-toggle') || header.querySelector('.sticky-nav');
    header.insertBefore(box, before);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lang-btn]');
      if (b) set(b.dataset.langBtn);
    });
  }

  window.wackI18n = { t, get lang() { return lang; }, set, refresh: apply };

  mountSwitch();
  apply();
})();
