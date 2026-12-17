/*!
 * 東北大学新聞 ウェブサイト用スクリプト（本番）
 * https://github.com/tonpdata-git/ton-press-web
 *
 * 役割分担：
 *   - 記事本文・記事一覧・固定ページ・コメント・人気記事 … Blogger が HTML を組む（theme/theme.xml）
 *   - ヘッダー・フッター・トップページの特集と記事ブロック … このファイルが組む
 * トップの記事は、ページを開くたびに Blogger の公開フィード（/feeds/posts/summary）から取る。
 */
(function () {
  'use strict';

  /* ======================================================
   * 設定：ここだけ直せば、メニューやトップの並びを変えられる
   * ====================================================== */
  var CONFIG = {
    // トップに並べるラベル（左：Blogger のラベル名、右：英字の小見出し）
    sections: [
      ['インタビュー', 'INTERVIEW'],
      ['研究', 'RESEARCH'],
      ['イベント', 'EVENTS'],
      ['七大戦', 'NANADAISEN'],
      ['ネタ記事', 'LIGHT READS'],
      ['新入生向け', 'FOR FRESHERS']
    ],
    perSection: 3,        // 各ブロックに出す記事数
    slides: 4,            // 大きな特集の枚数
    newArrivals: 4,       // 「新着記事」の件数
    slideSeconds: 6,      // 特集が切り替わる間隔（秒）
    // トップを開いたときの開幕演出。やめたいときは enabled を false にするだけ
    // minMs：演出を最低限見せる長さ／maxMs：記事が遅くても幕を上げる長さ（ミリ秒）
    intro: { enabled: true, minMs: 2700, maxMs: 4200 },
    // キャッチコピー。{周年} は、創刊日（1966年11月25日）から数えた周年に自動で置き換わる（毎年11月25日に1つ上がる）
    tagline: '創刊{周年}周年　学生目線の記事を届ける東北大学新聞',
    founded: '1966-11-25',
    // ヘッダーのメニュー（[表示名, リンク先]）
    nav: [
      ['トップ', '/'],
      ['新着', '/search'],   // 全記事を新しい順に（2026-10-26、部員の要望）
      ['インタビュー', '/search/label/インタビュー'],
      ['研究', '/search/label/研究'],
      ['イベント', '/search/label/イベント'],
      ['七大戦', '/search/label/七大戦'],
      ['ネタ記事', '/search/label/ネタ記事'],
      ['報道部とは', '/p/blog-page_41.html'],
      ['PDF版', '/p/blog-page_7286.html']
    ],
    // 進路データ（旧テーマのサイドバーにあったもの）。PDF版のページの末尾に出す
    careerPage: '/p/blog-page_7286.html',
    pdfArchivePage: '/p/blog-page_23.html',   // 昨年度以前のPDF
    careerData: [
      ['進路データ2024', '/2024/10/524.html'],
      ['進路データ2023', '/2023/10/shin.html'],
      ['進路データ2022', '/2022/11/shinro22.html'],
      ['進路データ2021', '/2021/09/sinro21.html'],
      ['進路データ2020', '/2021/08/sinro2020.html'],
      ['進路データ2019', '/2019/12/shinrodata2019.html']
    ],
    // 2015年に作った学部ごとの就職データ（中身は2013・2014年度）（固定ページ）。進路データの欄の中で、押すとその場に開く
    careerOld: [
      ['文学部', '/p/blog-page_13.html'],
      ['教育学部', '/p/blog-page_1.html'],
      ['法学部', '/p/blog-page_43.html'],
      ['経済学部', '/p/blog-page_3.html'],
      ['理学研究科', '/p/blog-page_59.html'],
      ['薬学研究科', '/p/blog-page_49.html'],
      ['工学研究科', '/p/blog-page_95.html'],
      ['農学研究科', '/p/blog-page_78.html']
    ],
    footer: {
      about: [
        ['報道部について', '/p/blog-page_41.html'],
        ['「東北大学新聞」とは', '/p/blog-page_73.html'],
        ['新聞配布場所一覧', '/p/blog-page_19.html'],
        // 「報道部について」の最後に部員募集の案内がある（旧テーマの「入部を希望する方へ」の置き換え）
        ['入部を希望する方へ', '/p/blog-page_41.html'],
        ['活動紹介', '/p/blog-page_27.html'],
        ['活動歳時記', '/p/blog-page_28.html'],
        ['特設ページアーカイブ', '/p/blog-page_18.html']
      ],
      contact: [
        ['お問い合わせ', '/p/blog-page_15.html'],
        ['広告掲載について', '/p/blog-page_12.html'],
        ['無料定期購読のご案内', '/p/blog-page_96.html'],
        ['読者アンケート', '/p/blog-page_25.html'],
        ['PDF版', '/p/blog-page_7286.html'],
        ['X（@ton_press）', 'https://twitter.com/ton_press']
      ]
    }
  };

  // 創刊からの周年を数えて、キャッチコピーに入れる
  (function () {
    var f = CONFIG.founded.split('-').map(Number), now = new Date();
    var n = now.getFullYear() - f[0];
    if (now.getMonth() + 1 < f[1] || (now.getMonth() + 1 === f[1] && now.getDate() < f[2])) n--;
    CONFIG.tagline = CONFIG.tagline.replace('{周年}', n);
  })();

  /* ---------- 道具 ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ASSETS = (function () {
    // このスクリプトと同じ場所の assets/ を使う（jsDelivr の版番号に追従する）
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^/]*$/, '') + 'assets/' : 'assets/';
  })();
  var PAGE = document.body.getAttribute('data-page') || 'list';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function ymd(iso) { return String(iso).slice(0, 10).replace(/-/g, '/'); }
  function img(p) {
    return p.img
      ? '<img loading="lazy" src="' + esc(p.img) + '" alt="">'
      : '<div class="noimg"><img src="' + ASSETS + 'logo.png" alt=""></div>';
  }
  // Blogger の画像の住所に入っている大きさ（/s72-c/ /s72-w400-h266-c/ /w240/ =w240 など）を、幅 w に書き換える
  function sized(url, w) {
    return String(url).replace(/\/[swh]\d+(-[a-z0-9]+)*\//, '/w' + w + '/')
      .replace(/=[swh]\d+(-[a-z0-9]+)*$/, '=w' + w);
  }
  function here(href) {
    try { return decodeURI(location.pathname) === decodeURI(href); } catch (e) { return false; }
  }

  /* ---------- ヘッダー・フッター ---------- */
  function renderChrome() {
    var hd = $('#hd'), ft = $('#ft');
    if (hd) {
      hd.innerHTML = '<div class="wrap">' +
        '<a class="logo" href="/" aria-label="東北大学新聞 トップへ"><img src="' + ASSETS + 'logo.png" alt="東北大学新聞 TOHOKU UNIVERSITY PRESS"></a>' +
        '<p class="tag">' + esc(CONFIG.tagline) + '</p>' +
        '<nav class="nav" aria-label="メニュー">' + CONFIG.nav.map(function (n) {
          var on = here(n[1]) || (n[1] === '/' && PAGE === 'index');
          return '<a href="' + esc(n[1]) + '"' + (on ? ' class="on" aria-current="page"' : '') + '>' + esc(n[0]) + '</a>';
        }).join('') + '</nav>' +
        '<form class="search" action="/search" method="get" role="search">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<input name="q" placeholder="記事を検索" aria-label="記事を検索"><button>検索</button></form></div>';
      // 大きいヘッダーが画面から消えたら、同じ中身の細い帯を上から出す。
      // 大きいヘッダーの位置も大きさも変えないので、記事に重なることも、ページが跳ねることもない
      var bar = document.createElement('div');
      bar.className = 'hd mini hdfix';
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = hd.innerHTML;
      bar.querySelector('.nav').setAttribute('aria-label', 'メニュー（固定）');
      bar.querySelectorAll('a,input,button').forEach(function (el) { el.setAttribute('tabindex', '-1'); });
      document.body.appendChild(bar);
      var shown = false;
      var onScroll = function () {
        var past = hd.getBoundingClientRect().bottom < 0;
        if (past === shown) return;
        shown = past;
        bar.classList.toggle('show', past);
        bar.setAttribute('aria-hidden', past ? 'false' : 'true');
        bar.querySelectorAll('a,input,button').forEach(function (el) {
          if (past) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1');
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      onScroll();
    }
    if (ft) {
      var list = function (a) { return a.map(function (l) { return '<a href="' + esc(l[1]) + '">' + esc(l[0]) + '</a>'; }).join(''); };
      ft.innerHTML = '<div class="wrap">' +
        '<div><img src="' + ASSETS + 'logo-white.png" alt="東北大学新聞"><div>東北大学学友会報道部が発行する学生新聞です。<br>Since 1966/11/25</div></div>' +
        '<div><h4>ABOUT</h4>' + list(CONFIG.footer.about) + '</div>' +
        '<div><h4>CONTACT</h4>' + list(CONFIG.footer.contact) + '</div>' +
        '<small>© 東北大学学友会報道部</small></div>';
    }
  }

  /* ---------- 公開フィード ---------- */
  // Blogger のフィード 1 件を、画面で使う形に直す
  function fromEntry(e) {
    var link = (e.link || []).filter(function (l) { return l.rel === 'alternate'; })[0];
    var thumb = e.media$thumbnail && e.media$thumbnail.url;
    var text = ((e.summary || e.content || {}).$t || '').replace(/<[^>]+>/g, ' ');
    // &nbsp; などの記号を文字に戻す（textarea は中身を実行しないので安全）
    var dec = document.createElement('textarea'); dec.innerHTML = text;
    text = dec.value.replace(/\s+/g, ' ').trim();
    return {
      title: e.title.$t,
      url: link ? link.href : '#',
      date: e.published.$t,
      // サムネイルは 72px で来るので、大きい版の住所に書き換える（高解像度の画面でも粗くならない幅）
      img: thumb ? sized(thumb, 1200) : null,
      summary: text.slice(0, 110),
      labels: (e.category || []).map(function (c) { return c.term; })
    };
  }
  function feed(label, n) {
    var path = '/feeds/posts/summary' + (label ? '/-/' + encodeURIComponent(label) : '') +
      '?alt=json&max-results=' + n;
    // same-origin：限定公開のブログ（試験用）では、閲覧を許された人のログイン情報が要る
    return fetch(path, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { return (j.feed.entry || []).map(fromEntry); });
  }

  /* ---------- トップページ ---------- */
  function lab(p, l) { return l || p.labels[0] || '記事'; }
  function newsRow(p) {
    return '<a class="news" href="' + esc(p.url) + '"><div class="ph">' + img(p) + '</div><div><span class="meta"><span class="lab">' +
      esc(lab(p)) + '</span> ・ ' + ymd(p.date) + '</span><b>' + esc(p.title) + '</b></div><span class="chev">›</span></a>';
  }
  function card(p, l) {
    return '<a class="card" href="' + esc(p.url) + '"><div class="ph">' + img(p) + '</div><div class="b"><span class="meta">' +
      esc(lab(p, l)) + ' ・ ' + ymd(p.date) + '</span><h3>' + esc(p.title) + '</h3><p>' + esc(p.summary) + '</p><span class="go circ">›</span></div></a>';
  }
  function secHead(l, e, all) {
    // 見出しは文字だけ（英字の小見出し・飾り線は付けない）。第 2 引数 e は互換のため残している
    return '<div class="sh"><h2>' + esc(l) + '</h2>' +
      (all ? '<a class="all" href="' + esc(all) + '">すべて見る <span class="circ" aria-hidden="true">›</span></a>' : '') + '</div>';
  }

  function renderHome(latest, bySection) {
    var hero = $('#hero'), blocks = $('#blocks');
    if (!hero || !blocks) return;
    if (!latest.length) {
      // 記事が取れなかったときに、空の黒い箱を出さない
      hero.innerHTML = '<div class="panel" style="grid-column:1/-1;padding:28px">記事を読み込めませんでした。時間をおいて再読み込みしてください。</div>';
      return;
    }
    var slides = latest.filter(function (p) { return p.img; }).slice(0, CONFIG.slides);
    var rest = latest.filter(function (p) { return p !== slides[0]; }).slice(0, CONFIG.newArrivals);
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    hero.innerHTML = '<div class="slider" aria-roledescription="carousel" aria-label="特集">' +
      slides.map(function (p, i) {
        return '<div class="slide' + (i ? '' : ' on') + '" aria-hidden="' + (i ? 'true' : 'false') + '">' + img(p) +
          '<div class="t"><span class="chip">' + esc(lab(p)) + '</span><h2>' + esc(p.title) + '</h2><p>' + esc(p.summary) +
          '</p><a class="pill" href="' + esc(p.url) + '"' + (i ? ' tabindex="-1"' : '') + '>記事を読む <i>→</i></a></div></div>';
      }).join('') +
      (slides.length > 1 ? '<div class="pager"><button type="button" aria-label="前へ" data-d="-1">‹</button><span id="pn">01 / ' +
        pad(slides.length) + '</span><button type="button" aria-label="次へ" data-d="1">›</button></div>' : '') + '</div>' +
      '<div class="panel"><div class="ph2"><h2>新着記事</h2></div>' +
      rest.map(newsRow).join('') +
      '<a class="more-link" href="/search">すべての新着記事 <span aria-hidden="true">›</span></a></div>';

    blocks.innerHTML = CONFIG.sections.map(function (s, i) {
      var items = (bySection[i] || []).slice(0, CONFIG.perSection);
      if (!items.length) return '';
      return '<section class="sec">' + secHead(s[0], s[1], '/search/label/' + encodeURIComponent(s[0])) +
        '<div class="cards">' + items.map(function (p) { return card(p, s[0]); }).join('') + '</div></section>';
    }).join('') +
      '<div class="band"><div><h2>紙面で読む</h2><p>東北大学新聞の最新号と過去の号をPDFで公開しています。</p></div>' +
      '<a class="pill" href="/p/blog-page_7286.html">PDF版の一覧へ <i>→</i></a></div>';

    // 特集の切り替え
    var el = hero.querySelectorAll('.slide'), cur = 0, timer;
    if (el.length < 2) return;
    function go(n) {
      el[cur].classList.remove('on'); el[cur].setAttribute('aria-hidden', 'true');
      el[cur].querySelector('.pill').setAttribute('tabindex', '-1');
      cur = (n + el.length) % el.length;
      el[cur].classList.add('on'); el[cur].setAttribute('aria-hidden', 'false');
      el[cur].querySelector('.pill').removeAttribute('tabindex');
      $('#pn').textContent = pad(cur + 1) + ' / ' + pad(el.length);
    }
    function auto() { clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, CONFIG.slideSeconds * 1000); }
    hero.querySelectorAll('.pager button').forEach(function (b) {
      b.addEventListener('click', function () { go(cur + (+b.getAttribute('data-d'))); auto(); });
    });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) auto();
  }

  // 新着とラベル 6 つを同時に取る（7 回だが並行するので約 1 秒）。
  // 150 件を 1 回で取ってラベルで振り分ける案は、量が 3 倍になり、直近に無いラベルも出るので遅かった（2026-10-07 実測）
  function loadHome() {
    var jobs = [feed(null, 12)].concat(CONFIG.sections.map(function (s) { return feed(s[0], CONFIG.perSection); }));
    return Promise.all(jobs.map(function (j) { return j.catch(function () { return []; }); }))
      .then(function (r) {
        if (!r[0].length) throw new Error('empty');
        renderHome(r[0], r.slice(1));
      })
      .catch(function () {
        // 手元で開いたとき（フィードに届かないとき）は見本のデータで描く
        var S = window.TONPRESS_SNAPSHOT;
        if (S) renderHome(S.latest, CONFIG.sections.map(function (s) { return S[s[0]] || []; }));
        else renderHome([], []);
      });
  }

  /* ---------- 全記事の一覧（/search）：見出しを「新着記事」にする ----------
   * テーマは検索語が無いときの見出しを想定しておらず「「」の検索結果」と出ていた */
  function fixLatestHeading() {
    if (PAGE !== 'list' || location.pathname !== '/search') return;
    var q = new URLSearchParams(location.search).get('q');
    if (q) return;
    var h = $('.lh .sh h2');
    if (h) h.textContent = '新着記事';
    var crumb = $('.crumb');
    if (crumb) crumb.innerHTML = crumb.innerHTML.replace('検索結果', '新着記事');
    var lh = $('.lh');
    if (lh && !lh.querySelector('p')) {
      var p = document.createElement('p');
      p.textContent = 'すべての記事を新しい順に並べています。';
      lh.appendChild(p);
    }
  }

  /* ---------- 記事カードに「リンクをコピー」「Xで投稿」を付ける ----------
   * 一覧から記事を開かずにリンクを取れるようにする（2026-10-26、部員の要望「リンクをコピーできなくて X に載せられない」）。
   * カードは丸ごと <a> なので、ボタンは中に入れず、外側の箱に並べる */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, ng) {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? ok() : ng(); } catch (e) { ng(e); }
      t.remove();
    });
  }
  function decorateCards(root) {
    (root || document).querySelectorAll('a.card:not([data-act])').forEach(function (a) {
      a.setAttribute('data-act', '');
      var url = a.href, h = a.querySelector('h3'), title = h ? h.textContent.trim() : '';
      var box = document.createElement('div');
      box.className = 'card-wrap';
      a.parentNode.insertBefore(box, a);
      box.appendChild(a);
      var act = document.createElement('div');
      act.className = 'card-act';
      act.innerHTML = '<button type="button" class="act-copy">リンクをコピー</button>' +
        '<a class="act-x" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=' +
        encodeURIComponent(url) + '&amp;text=' + encodeURIComponent(title) + '">Xで投稿</a>';
      box.appendChild(act);
      var b = act.querySelector('.act-copy');
      b.addEventListener('click', function () {
        copyText(url).then(function () {
          b.textContent = 'コピーしました'; b.classList.add('done');
          setTimeout(function () { b.textContent = 'リンクをコピー'; b.classList.remove('done'); }, 1800);
        }, function () { window.prompt('このリンクをコピーしてください', url); });
      });
    });
  }

  /* ---------- 画像 ---------- */
  // theme.xml が組む一覧・人気記事の写真は小さい版（640px・240px）なので、表示の大きさに見合う版に替える
  function sharpenThumbs() {
    document.querySelectorAll('.card .ph img, .news .ph img').forEach(function (im) {
      var w = im.closest('.news') ? 480 : 1200, src = sized(im.getAttribute('src'), w);
      if (src !== im.getAttribute('src')) im.src = src;
    });
  }
  // 記事内の写真を押したときの拡大。Blogger 標準の拡大は写真の大きさで出方が変わるので、
  // それより先にクリックを受け取り、どの写真も同じ枠（画面の 92%×88%）に収めて出す
  function zoomImages() {
    if (PAGE !== 'article' && PAGE !== 'page') return;
    window.addEventListener('click', function (ev) {
      var im = ev.target.closest && ev.target.closest('.post-body img');
      if (!im || ev.button) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      var a = im.closest('a'), href = a && a.getAttribute('href');
      var src = href && /googleusercontent|bp\.blogspot/.test(href) ? href : im.currentSrc || im.src;
      var box = document.createElement('div');
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '写真の拡大');
      // 大きい版が届くまでは、いま表示している小さい版をぼかして出し、回る輪で読み込み中と分かるようにする
      box.className = 'zoom loading';
      box.innerHTML = '<img alt="" src="' + esc(im.currentSrc || im.src) + '"><span class="zoom-spin" aria-label="読み込み中"></span>' +
        '<button type="button" aria-label="閉じる">×</button>';
      var big = new Image(), shown = box.querySelector('img');
      big.onload = function () { shown.src = big.src; box.classList.remove('loading'); };
      big.onerror = function () { box.classList.remove('loading'); };
      big.src = sized(src, 2000);
      document.body.appendChild(box);
      requestAnimationFrame(function () { box.classList.add('on'); });
      function close() {
        box.classList.remove('on'); document.removeEventListener('keydown', key);
        setTimeout(function () { box.remove(); }, 200);
      }
      function key(e) { if (e.key === 'Escape') close(); }
      box.addEventListener('click', close);
      document.addEventListener('keydown', key);
      box.querySelector('button').focus();
    }, true);
  }

  /* ---------- 開幕演出（トップ・1 回の訪問で 1 度だけ） ----------
   * 幕で覆い、ロゴを左から描き、キャッチコピーを 1 文字ずつ出す。記事がそろったら幕が上に抜ける。
   * 幕は JS が差し込むので、JS が止まっても幕が残ることはない */
  function intro() {
    var c = CONFIG.intro;
    if (!c || !c.enabled || PAGE !== 'index') return null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    try {
      if (sessionStorage.getItem('tp-intro')) return null;
      sessionStorage.setItem('tp-intro', '1');
    } catch (e) { /* 保存できない環境では毎回出す */ }

    var root = document.documentElement;
    var el = document.createElement('div');
    el.className = 'intro';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="intro-in"><img class="intro-logo" src="' + ASSETS + 'logo-white.png" alt="">' +
      '<p class="intro-tag">' + Array.from(CONFIG.tagline).map(function (ch, i) {
        return '<span style="--i:' + i + '">' + (ch === ' ' || ch === '　' ? '&#12288;' : esc(ch)) + '</span>';
      }).join('') + '</p></div>';
    document.body.appendChild(el);
    root.classList.add('intro-lock');

    var start = Date.now(), closed = false;
    function close() {
      if (closed) return;
      closed = true;
      window.removeEventListener('keydown', close);
      el.classList.add('out');
      root.classList.remove('intro-lock');
      root.classList.add('intro-done');   // 幕が上がると同時に、特集とカードが浮き上がる
      setTimeout(function () { el.remove(); }, 1300);
    }
    el.addEventListener('click', close);          // 押せば飛ばせる
    window.addEventListener('keydown', close);
    setTimeout(close, c.maxMs);                    // 記事が遅くても待たせすぎない
    return {
      ready: function () { setTimeout(close, Math.max(0, c.minMs - (Date.now() - start))); }
    };
  }

  /* ---------- 記事ページ：共有ボタン ---------- */
  function renderShare() {
    document.querySelectorAll('[data-share]').forEach(function (box) {
      var url = box.getAttribute('data-url') || location.href;
      var title = box.getAttribute('data-title') || document.title;
      var u = encodeURIComponent(url), t = encodeURIComponent(title);
      box.innerHTML = '<b>SHARE</b>' +
        '<a href="https://twitter.com/intent/tweet?url=' + u + '&amp;text=' + t + '" target="_blank" rel="noopener">X</a>' +
        '<a href="https://social-plugins.line.me/lineit/share?url=' + u + '" target="_blank" rel="noopener">LINE</a>' +
        '<button type="button">URLをコピー</button>';
      var btn = box.querySelector('button');
      btn.addEventListener('click', function () {
        var done = function () { btn.textContent = 'コピーしました'; };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () {});
      });
    });
  }

  /* ---------- PDF版のページ：手書きのリンクを号ごとのカードに組み直す ----------
   * ページ本文（Blogger の「ページ」で部員が更新する所）は今まで通り
   *   「4月号（508号） 全面/1面/2面 …」のように書けばよい。読み取ってカードにする。
   * 読み取れる号が 2 つ未満なら、何もしない（元の本文をそのまま見せる） */
  function onPdfPage() {
    return PAGE === 'page' && (location.pathname === CONFIG.careerPage ||
      (location.hostname !== 'ton-press.blogspot.com' && /^PDF版/.test(document.title)));
  }
  // 「昨年度以前のPDF」のページ。最新号の印と進路データは出さない
  function onPdfArchive() {
    return PAGE === 'page' && (location.pathname === CONFIG.pdfArchivePage ||
      (location.hostname !== 'ton-press.blogspot.com' && /^昨年度以前/.test(document.title)));
  }
  function buildPdfIssues() {
    var archive = onPdfArchive();
    if (!onPdfPage() && !archive) return;
    var body = $('.post-body');
    if (!body) return;
    var issues = [], extras = [], note = '', year = '', cur = null, last = null;
    // 全角の数字や括弧（「１面」「（500号）」）を半角にそろえる
    function norm(x) { return (x.normalize ? x.normalize('NFKC') : x).replace(/[\s ]+/g, ' ').trim(); }
    var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (var n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeType === 1) {
        if (n.tagName !== 'A') continue;
        var t = norm(n.textContent).replace(/\s/g, '');
        // 古い号には「3」と「面」が別々のリンクになっているものがある
        if (t === '面' && last && last.url === n.href) { last.label += '面'; continue; }
        if (/^(全面|[\d,、]+面?)(\(.+\))?$/.test(t) && cur) {
          last = { label: t, url: n.href };
          cur.parts.push(last);
        } else if (t) extras.push({ label: t, url: n.href });
        continue;
      }
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('a')) continue;   // リンクの中の字は上で拾った
      var s = norm(n.nodeValue);
      if (!s) continue;
      var y = s.match(/(\d{4})年度/); if (y) year = y[1];
      if (/無断転載|DL|ダウンロード/.test(s) && !note) { note = s.replace(/\s*\d{4}年度.*$/, ''); continue; }
      // 号外は「号外(里見総長退任特別号)」のように書かれるので、行ごと題にする
      if (/^号外/.test(s)) { cur = { name: s, year: year, parts: [] }; issues.push(cur); continue; }
      // 「1月号」と「(491号)」が別の行に分かれているもの
      var only = s.match(/^\((\d+)号\)$/);
      if (only) { if (cur && !cur.no) cur.no = only[1]; continue; }
      var re = /(\S*?号)\s*(?:\((\d+)号\))?/g, m;
      while ((m = re.exec(s))) {
        if (/^\d+号$/.test(m[1])) continue;   // 「(500号)」だけの断片
        cur = { name: m[1].replace(/[/／]$/, ''), no: m[2], year: year, parts: [] };
        issues.push(cur);
      }
    }
    issues = issues.filter(function (i) { return i.parts.length; });
    if (issues.length < 2) return;

    var byYear = {}, years = [];
    issues.forEach(function (i) {
      var k = i.year || '';
      if (!byYear[k]) { byYear[k] = []; years.push(k); }
      byYear[k].push(i);
    });
    // 年度の並びは新しい年度を先に。年度の中は、号数が古い順に書かれていれば逆にして新しい号を先にする
    years.sort(function (p, q) { return (q || 0) - (p || 0); });
    years.forEach(function (k) {
      var nos = byYear[k].filter(function (i) { return i.no; }).map(function (i) { return +i.no; });
      if (nos.length > 1 ? nos[0] < nos[nos.length - 1] : byYear[k].length > 1 && !archive) byYear[k].reverse();
    });
    var html = '<div class="pdfbox">' + (note ? '<p class="pdf-note">' + esc(note) + '</p>' : '');
    if (years.length > 3) html += '<nav class="pdf-years" aria-label="年度">' + years.map(function (k) {
      return k ? '<a href="#y' + esc(k) + '">' + esc(k) + '</a>' : '';
    }).join('') + '</nav>';
    years.forEach(function (k, yi) {
      if (k) html += '<h2 class="pdf-year" id="y' + esc(k) + '">' + esc(k) + '年度</h2>';
      var top = yi === 0 && !archive;
      html += '<div class="issues">' + byYear[k].map(function (i, ii) {
        var full = i.parts.filter(function (p) { return p.label === '全面'; })[0];
        var pages = i.parts.filter(function (p) { return p.label !== '全面'; });
        return '<div class="issue' + (top && ii === 0 ? ' latest' : '') + '">' +
          (top && ii === 0 ? '<span class="badge">最新号</span>' : '') +
          '<h3>' + esc(i.name) + (i.no ? '<span class="no">第' + esc(i.no) + '号</span>' : '') + '</h3>' +
          (full ? '<a class="full" href="' + esc(full.url) + '" target="_blank" rel="noopener">全面を読む</a>' : '') +
          (pages.length ? '<div class="parts">' + pages.map(function (p) {
            return '<a href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="' + esc(i.name + ' ' + p.label) + '">' + esc(p.label) + '</a>';
          }).join('') + '</div>' : '') + '</div>';
      }).join('') + '</div>';
    });
    if (extras.length) html += '<div class="pdf-more">' + extras.map(function (x) {
      return '<a href="' + esc(x.url) + '">' + esc(x.label) + ' ›</a>';
    }).join('') + '</div>';
    html += '</div>';
    body.insertAdjacentHTML('beforebegin', html);
    body.hidden = true;   // 元の本文は消さずに隠すだけ（読み取りに失敗したら hidden を外せば元通り）
  }

  /* ---------- 右の欄のラベル：多いときは 12 個で畳む ---------- */
  function foldTags() {
    document.querySelectorAll('.side .tags').forEach(function (box) {
      var n = box.querySelectorAll('a').length;
      if (n <= 14) return;
      box.classList.add('folded');
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'more';
      b.textContent = 'すべて表示（' + n + '）';
      b.addEventListener('click', function () { box.classList.remove('folded'); b.remove(); });
      box.appendChild(b);
    });
  }

  /* ---------- PDF版のページ：進路データの欄を足す ---------- */
  function renderCareerData() {
    if (PAGE !== 'page' || !CONFIG.careerData.length) return;
    var body = $('.post-body');
    if (!body || !onPdfPage()) return;   // 試験用ブログでは住所が違うので、題名でも判定する
    var box = document.createElement('section');
    box.className = 'career';
    box.innerHTML = '<div class="sh"><h2>進路データ</h2></div>' +
      '<p>東北大生の卒業後の進路をまとめた記事です。</p><div class="tags">' +
      CONFIG.careerData.map(function (c) { return '<a href="' + esc(c[1]) + '">' + esc(c[0]) + '</a>'; }).join('') + '</div>' +
      (CONFIG.careerOld.length ? '<h3 class="career-sub">学部別の就職データ（2013・2014年度）</h3><div class="tags career-old">' +
        CONFIG.careerOld.map(function (c) {
          return '<a href="' + esc(c[1]) + '" aria-expanded="false">' + esc(c[0]) + '</a>';
        }).join('') + '</div><div class="career-view" hidden></div>' : '');
    body.parentNode.insertBefore(box, body.nextSibling);

    // 古い学部別のページは、別のページへ飛ばずに、その場で本文を読み込んで開く
    var view = $('.career-view', box), cache = {};
    box.querySelectorAll('.career-old a').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        var open = a.getAttribute('aria-expanded') === 'true';
        box.querySelectorAll('.career-old a').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
        if (open) { view.hidden = true; return; }
        a.setAttribute('aria-expanded', 'true');
        view.hidden = false;
        var url = a.getAttribute('href');
        function show(html) {
          view.innerHTML = '<div class="career-view-head"><b>' + esc(a.textContent) + '　就職データ</b>' +
            '<a href="' + esc(url) + '">ページで開く ›</a></div>' + html;
        }
        if (cache[url]) return show(cache[url]);
        view.innerHTML = '<p class="career-loading">読み込み中…</p>';
        fetch(url).then(function (r) { return r.text(); }).then(function (t) {
          var doc = new DOMParser().parseFromString(t, 'text/html'), pb = doc.querySelector('.post-body');
          cache[url] = pb ? pb.innerHTML : '<p>読み込めませんでした。</p>';
          if (a.getAttribute('aria-expanded') === 'true') show(cache[url]);
        }, function () { location.href = url; });
      });
    });
  }

  /* ---------- 試験用ブログ：固定ページの住所を題名で引き直す ----------
   * 固定ページの住所（/p/blog-page_41.html など）は本番のもの。記事を取り込んだ試験用ブログでは
   * 別の住所になるので、本番以外で開いたときだけ、題名を手がかりに差し替える */
  var PRODUCTION_HOST = 'ton-press.blogspot.com';
  var PAGE_TITLES = {
    '/p/blog-page_41.html': '報道部について',
    '/p/blog-page_73.html': '「東北大学新聞」とは',
    '/p/blog-page_19.html': '新聞配布場所一覧',
    '/p/blog-page_7286.html': 'PDF版',
    '/p/blog-page_15.html': 'お問い合わせ方法',
    '/p/blog-page_12.html': '広告掲載について'
  };
  function relinkPagesOffProduction() {
    if (location.hostname === PRODUCTION_HOST) return;
    fetch('/feeds/pages/default?alt=json&max-results=100', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) return;
        var byTitle = {};
        (j.feed.entry || []).forEach(function (e) {
          var l = (e.link || []).filter(function (x) { return x.rel === 'alternate'; })[0];
          if (l) byTitle[e.title.$t.trim()] = new URL(l.href).pathname;
        });
        document.querySelectorAll('a[href^="/p/"]').forEach(function (a) {
          var t = PAGE_TITLES[a.getAttribute('href')];
          if (t && byTitle[t]) a.setAttribute('href', byTitle[t]);
        });
      })
      .catch(function () {});
  }

  renderChrome();
  if (PAGE === 'index') {
    var curtain = intro();
    loadHome().then(function () { decorateCards(); if (curtain) curtain.ready(); });
  }
  renderShare();
  fixLatestHeading();
  if (PAGE !== 'index') decorateCards();
  buildPdfIssues();
  renderCareerData();
  foldTags();
  relinkPagesOffProduction();
  sharpenThumbs();
  zoomImages();
})();
