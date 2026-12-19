/*==============================================
  共通挙動（バニラJS）
==============================================*/

// SP ドロワー（.sp-menu-btn → html / ボタン / ドロワーに is-open）
(function () {
  var btn = document.querySelector('.sp-menu-btn');
  var drawer = document.querySelector('.sp-navi-drawer');
  if (!btn || !drawer) return;
  var html = document.documentElement;

  function setOpen(open) {
    [html, btn, drawer].forEach(function (el) { el.classList.toggle('is-open', open); });
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    setOpen(!btn.classList.contains('is-open'));
  });
  drawer.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setOpen(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.classList.contains('is-open')) {
      setOpen(false);
      btn.focus();
    }
  });
  window.matchMedia('(min-width: 769px)').addEventListener('change', function (mq) {
    if (mq.matches) setOpen(false);
  });
})();

/*----------------------------------------------
  お問い合わせ（デモ）：入力 → 確認 → 完了
  入力値は sessionStorage にのみ保持し、どこにも送信しない
----------------------------------------------*/
var CONTACT_KEY = 'aozora-contact';
var CONTACT_FIELDS = ['name', 'tel', 'email', 'category', 'message', 'method'];

// 入力画面
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;

  // 確認画面から戻ったときは入力値を復元
  try {
    var saved = JSON.parse(sessionStorage.getItem(CONTACT_KEY) || 'null');
    if (saved) {
      CONTACT_FIELDS.forEach(function (key) {
        var el = form.elements[key];
        if (!el || !saved[key]) return;
        if (el instanceof RadioNodeList) {
          Array.prototype.forEach.call(el, function (r) { r.checked = r.value === saved[key]; });
        } else {
          el.value = saved[key];
        }
      });
    }
  } catch (e) { /* noop */ }

  function check(el) {
    var err = document.getElementById(el.id + '-error');
    var ok = el.checkValidity();
    el.classList.toggle('is-invalid', !ok);
    el.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (err) {
      err.classList.toggle('is-show', !ok);
      if (!ok) el.setAttribute('aria-describedby', err.id);
    }
    return ok;
  }

  form.querySelectorAll('[required]').forEach(function (el) {
    el.addEventListener('blur', function () { check(el); });
    el.addEventListener('change', function () { if (el.classList.contains('is-invalid')) check(el); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstNg = null;
    form.querySelectorAll('[required]').forEach(function (el) {
      if (!check(el) && !firstNg) firstNg = el;
    });
    if (firstNg) {
      firstNg.focus();
      return;
    }
    var data = {};
    CONTACT_FIELDS.forEach(function (key) {
      var el = form.elements[key];
      data[key] = el ? (el.value || '').trim() : '';
    });
    sessionStorage.setItem(CONTACT_KEY, JSON.stringify(data));
    window.location.href = form.getAttribute('action');
  });
})();

// 確認画面
(function () {
  var table = document.getElementById('confirm-table');
  if (!table) return;
  var data = null;
  try { data = JSON.parse(sessionStorage.getItem(CONTACT_KEY) || 'null'); } catch (e) { /* noop */ }
  if (!data) {
    // 直接アクセスされた場合は入力画面へ
    window.location.replace('../');
    return;
  }
  table.querySelectorAll('[data-field]').forEach(function (td) {
    td.textContent = data[td.getAttribute('data-field')] || '（未選択）';
  });
  var send = document.getElementById('confirm-send');
  if (send) {
    send.addEventListener('click', function () { sessionStorage.removeItem(CONTACT_KEY); });
  }
})();

/*----------------------------------------------
  サイト内検索（ビルド時に埋め込んだ索引をブラウザで検索）
----------------------------------------------*/
(function () {
  var indexEl = document.getElementById('search-index');
  if (!indexEl) return;
  var index = JSON.parse(indexEl.textContent);
  var root = '../';
  var q = (new URLSearchParams(window.location.search).get('s') || '').trim();
  var input = document.getElementById('search-input');
  var ttl = document.getElementById('page-ttl');
  var empty = document.getElementById('search-empty');
  var hit = document.getElementById('search-hit');
  var list = document.getElementById('search-list');
  var count = document.getElementById('search-count');

  if (input) input.value = q;
  if (!q) {
    ttl.textContent = 'サイト内検索';
    empty.querySelector('h2').textContent = 'キーワードを入力してください。';
    empty.querySelector('p').textContent = '施工事例・サービス・お知らせ・ブログから検索できます。';
    return;
  }

  ttl.textContent = '「' + q + '」の検索結果';
  document.title = '「' + q + '」の検索結果｜あおぞらリフォーム';

  var words = q.toLowerCase().split(/[\s　]+/).filter(Boolean);
  var results = index.filter(function (item) {
    var hay = (item.title + ' ' + item.text).toLowerCase();
    return words.every(function (w) { return hay.indexOf(w) !== -1; });
  });
  if (!results.length) return;

  empty.hidden = true;
  hit.hidden = false;
  count.textContent = results.length + '件のページが見つかりました';
  results.forEach(function (item) {
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = root + item.url;
    var tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = item.type;
    var t = document.createElement('p');
    t.className = 'search-list-ttl';
    t.textContent = item.title;
    var x = document.createElement('p');
    x.className = 'search-list-txt';
    x.textContent = item.text.length > 80 ? item.text.slice(0, 80) + '…' : item.text;
    a.append(tag, t, x);
    li.append(a);
    list.append(li);
  });
})();
