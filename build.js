/**
 * あおぞらリフォーム 静的サイトビルド
 *   node build.js   … templates/*.hbs + partials/*.hbs + data/*.json → 各ページの index.html
 * 出力先はこのフォルダ直下（ディレクトリ型URL：company/index.html など）。
 * リンク・画像パスはページ階層に応じた相対パス（{{root}}）で出力する。
 */
const fs = require('fs');
const path = require('path');
const Handlebars = require('handlebars');

const ROOT = __dirname;
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));

const site = json('data/site.json');
const worksData = json('data/works.json');
const newsData = json('data/news.json');
const blogData = json('data/blog.json');

// ---------- helpers ----------
Handlebars.registerHelper('eq', (a, b) => a === b);
fs.readdirSync(path.join(ROOT, 'partials')).forEach((f) => {
  if (f.endsWith('.hbs')) Handlebars.registerPartial(f.replace('.hbs', ''), read(`partials/${f}`));
});
const tpl = {};
const T = (name) => (tpl[name] ||= Handlebars.compile(read(`templates/${name}.hbs`)));

const dot = (d) => d.replace(/-/g, '.');
const catName = Object.fromEntries(worksData.categories.map((c) => [c.slug, c.name]));
const works = worksData.items.map((w) => ({ ...w, catName: catName[w.cat] }));
const news = newsData.items.map((n) => ({ ...n, dateDot: dot(n.date) }));
const blog = blogData.items.map((b) => ({ ...b, dateDot: dot(b.date) }));

const written = [];
function render(name, outPath, ctx) {
  const depth = outPath.split('/').length - 1;
  const root = ctx.root ?? (depth === 0 ? './' : '../'.repeat(depth));
  const urlPath = outPath.replace(/index\.html$/, '');
  const page = {
    canonical: site.url + urlPath,
    description: site.description,
    ...ctx.page,
  };
  page.title = page.isTop ? page.title : `${page.title}｜${site.name}`;
  const html = T(name)({ site, ...ctx, root, page });
  const file = path.join(ROOT, outPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html.replace(/\n\s*\n(\s*\n)+/g, '\n\n'));
  written.push(outPath);
}

function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}
// base: 'works/' など。1ページ目は base、2ページ目以降は base + 'page/N/'
function pager(base, total, cur) {
  const href = (n) => (n === 1 ? base : `${base}page/${n}/`);
  return {
    show: total > 1,
    prev: cur > 1 ? href(cur - 1) : null,
    next: cur < total ? href(cur + 1) : null,
    pages: Array.from({ length: total }, (_, i) => ({ num: i + 1, href: href(i + 1), current: i + 1 === cur })),
  };
}

// ---------- pages ----------
// トップ
render('index', 'index.html', {
  page: { isTop: true, nav: 'top', title: `${site.name}｜住み慣れた家を、今の暮らしに合う形へ。` },
  works: works.slice(0, 3),
  news: news.slice(0, 3),
});

// 会社概要
render('company', 'company/index.html', {
  page: { nav: 'company', title: '会社概要', description: `${site.company}の代表あいさつ・会社情報・沿革です。` },
  hero: { en: 'COMPANY', ttl: '会社概要' },
  crumbs: [{ label: '会社概要' }],
});

// サービス
render('service', 'service/index.html', {
  page: { nav: 'service', title: 'サービス', description: 'キッチン・浴室・トイレ・外壁塗装・バリアフリー・全面リフォーム。ご相談の多い6つのリフォームの料金目安と工期の目安をご紹介します。' },
  hero: { en: 'SERVICE', ttl: 'サービス' },
  crumbs: [{ label: 'サービス' }],
});

// 施工事例 一覧（すべて／カテゴリ別、ページ送り付き）
function worksList(list, base, cat) {
  const pages = chunk(list, worksData.perPage);
  pages.forEach((items, i) => {
    const n = i + 1;
    const label = cat ? `${catName[cat]}の施工事例` : '施工事例';
    const crumbs = cat
      ? [{ label: '施工事例', href: 'works/' }, { label: catName[cat] }]
      : [{ label: '施工事例' }];
    render('works-list', `${base}${n > 1 ? `page/${n}/` : ''}index.html`, {
      page: {
        nav: 'works',
        title: `${label}${n > 1 ? `（${n}ページ目）` : ''}`,
        description: `${site.name}の${label}一覧です。工事前後の写真と費用・工期を掲載しています。`,
      },
      hero: { en: 'WORKS', ttl: '施工事例' },
      crumbs,
      items,
      categories: worksData.categories,
      currentCat: cat || null,
      currentCatName: cat ? catName[cat] : null,
      pager: pager(base, pages.length, n),
    });
  });
}
worksList(works, 'works/');
worksData.categories.forEach((c) => worksList(works.filter((w) => w.cat === c.slug), `works/category/${c.slug}/`, c.slug));

// 施工事例 詳細
works.forEach((item) => {
  render('works-detail', `works/${item.slug}/index.html`, {
    page: { nav: 'works', title: item.title, description: `${item.title}の施工事例です。施工場所：${item.place}／工期：${item.period}／費用：${item.price}（税込）` },
    hero: { en: 'WORKS', ttl: '施工事例' },
    crumbs: [{ label: '施工事例', href: 'works/' }, { label: item.title }],
    item,
  });
});

// お知らせ
chunk(news, newsData.perPage).forEach((items, i, all) => {
  const n = i + 1;
  render('news-list', `news/${n > 1 ? `page/${n}/` : ''}index.html`, {
    page: { nav: 'news', title: `お知らせ${n > 1 ? `（${n}ページ目）` : ''}`, description: `${site.name}からのお知らせ一覧です。` },
    hero: { en: 'NEWS', ttl: 'お知らせ' },
    crumbs: [{ label: 'お知らせ' }],
    items,
    pager: pager('news/', all.length, n),
  });
});
news.forEach((item) => {
  render('news-detail', `news/${item.slug}/index.html`, {
    page: { nav: 'news', title: item.title, description: item.body[0].slice(0, 110) },
    hero: { en: 'NEWS', ttl: 'お知らせ' },
    crumbs: [{ label: 'お知らせ', href: 'news/' }, { label: item.title }],
    item,
  });
});

// ブログ
chunk(blog, blogData.perPage).forEach((items, i, all) => {
  const n = i + 1;
  render('blog-list', `blog/${n > 1 ? `page/${n}/` : ''}index.html`, {
    page: { nav: 'blog', title: `ブログ${n > 1 ? `（${n}ページ目）` : ''}`, description: `リフォームの費用や時期の目安など、住まいに役立つ情報をお届けする${site.name}のブログです。` },
    hero: { en: 'BLOG', ttl: 'ブログ' },
    crumbs: [{ label: 'ブログ' }],
    items,
    pager: pager('blog/', all.length, n),
  });
});
blog.forEach((item) => {
  render('blog-detail', `blog/${item.slug}/index.html`, {
    page: { nav: 'blog', title: item.title, description: item.excerpt },
    hero: { en: 'BLOG', ttl: 'ブログ' },
    crumbs: [{ label: 'ブログ', href: 'blog/' }, { label: item.title }],
    item,
  });
});

// お問い合わせ（入力 → 確認 → 完了）
render('contact', 'contact/index.html', {
  page: { nav: 'contact', title: 'お問い合わせ', description: 'リフォームのご相談、現地調査・お見積もりのご依頼はこちらから。現地調査・お見積もりは無料です。' },
  hero: { en: 'CONTACT', ttl: 'お問い合わせ' },
  crumbs: [{ label: 'お問い合わせ' }],
});
render('contact-confirm', 'contact/confirm/index.html', {
  page: { nav: 'contact', title: 'お問い合わせ（入力内容の確認）', noindex: true, noCta: true },
  hero: { en: 'CONTACT', ttl: 'お問い合わせ' },
  crumbs: [{ label: 'お問い合わせ', href: 'contact/' }, { label: '入力内容の確認' }],
});
render('contact-thanks', 'contact/thanks/index.html', {
  page: { nav: 'contact', title: 'お問い合わせ（送信完了）', noindex: true, noCta: true },
  hero: { en: 'CONTACT', ttl: 'お問い合わせ' },
  crumbs: [{ label: 'お問い合わせ', href: 'contact/' }, { label: '送信完了' }],
});

// プライバシーポリシー
render('privacy', 'privacy-policy/index.html', {
  page: { title: 'プライバシーポリシー', description: `${site.company}の個人情報の取り扱いについて。` },
  hero: { en: 'PRIVACY POLICY', ttl: 'プライバシーポリシー' },
  crumbs: [{ label: 'プライバシーポリシー' }],
});

// 検索結果（静的サイトのため、ビルド時に作った索引をページに埋め込みブラウザで検索）
const index = [
  { url: '', type: 'ページ', title: 'トップ', text: '住み慣れた家を、今の暮らしに合う形へ。キッチンや浴室の水回りから外壁塗装まで。' + site.promises.map((p) => p.title + p.text).join('') },
  { url: 'company/', type: 'ページ', title: '会社概要', text: '代表あいさつ 会社情報 沿革 ' + site.profile.map((p) => p.td).join(' ') },
  ...site.services.map((s) => ({ url: `service/#${s.id}`, type: 'サービス', title: s.name, text: `${s.text} ${s.target}` })),
  ...works.map((w) => ({ url: `works/${w.slug}/`, type: '施工事例', title: w.title, text: `${w.catName} ${w.place} ${w.request} ${w.point}` })),
  ...news.map((n) => ({ url: `news/${n.slug}/`, type: 'お知らせ', title: n.title, text: n.body.join('') })),
  ...blog.map((b) => ({ url: `blog/${b.slug}/`, type: 'ブログ', title: b.title, text: b.excerpt + b.body.map((x) => x.p || x.h3).join('') })),
  { url: 'contact/', type: 'ページ', title: 'お問い合わせ', text: 'リフォームのご相談、現地調査・お見積もりのご依頼' },
  { url: 'privacy-policy/', type: 'ページ', title: 'プライバシーポリシー', text: '個人情報の取り扱い' },
];
render('search', 'search/index.html', {
  page: { title: '検索結果', noindex: true, noCta: true },
  hero: { en: 'SEARCH', ttl: '検索結果' },
  crumbs: [{ label: '検索結果' }],
  searchIndex: JSON.stringify(index).replace(/</g, '\\u003c'),
});

// 404（任意の階層で表示されるため、パスはサイトルート基準の絶対パス）
render('404', '404.html', {
  root: '/',
  page: { title: 'ページが見つかりませんでした', noindex: true, noCta: true },
});

console.log(`built ${written.length} pages`);
