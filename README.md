# あおぞらリフォーム（架空）静的サイト

Figma カンプ「デモ2 あおぞらリフォーム PCカンプ / SPカンプ」からコーディングした静的 HTML 一式です。

- PC：1440px カンプ／コンテンツ幅 1040px
- SP：375px カンプ／ブレークポイント 768px
- フォント：Noto Sans JP（Google Fonts）

## ビルド

```
npm install
npm run build        # SCSS → css/style.css、テンプレート → 各ページの index.html
npm run watch:css    # SCSS だけ監視してコンパイル
```

HTML は直接編集せず、`templates/`・`partials/`・`data/` を編集して `npm run build` してください（ビルドで上書きされます）。

| フォルダ | 内容 |
|---|---|
| `templates/` | ページのテンプレート（Handlebars） |
| `partials/` | head / header / footer / パンくず / カード などの共通パーツ |
| `data/` | サイト情報・サービス・施工事例・お知らせ・ブログの本文データ |
| `scss/` | foundation → globals → components → layouts → pages → utils → libs |
| `css/style.css` | コンパイル済み CSS |
| `js/behavior.js` | SP ドロワー、お問い合わせ（入力→確認→完了）、サイト内検索 |
| `images/` | 画像（`share/` はロゴ・favicon・OGP） |

## URL 一覧（スラッグ）

| ページ | URL |
|---|---|
| トップ | `/` |
| 会社概要 | `/company/` |
| サービス | `/service/`（`#kitchen` `#bath` `#toilet` `#exterior` `#barrier-free` `#full-renovation`） |
| 施工事例 一覧 | `/works/`、`/works/page/2/` |
| 施工事例 カテゴリ | `/works/category/kitchen/` `/works/category/water/` `/works/category/exterior/` `/works/category/other/` |
| 施工事例 詳細 | `/works/kitchen-k/` `/works/bath-s/` `/works/exterior-t/` `/works/toilet-m/` `/works/barrier-free-y/` `/works/full-renovation-n/` |
| お知らせ 一覧 | `/news/`、`/news/page/2/` |
| お知らせ 詳細 | `/news/year-end-holidays/` `/news/works-added/` `/news/free-estimate/` `/news/summer-holidays/` `/news/showroom-reservation/` `/news/website-open/` |
| ブログ 一覧 | `/blog/`、`/blog/page/2/` |
| ブログ 詳細 | `/blog/kitchen-reform-cost/` `/blog/exterior-painting-timing/` `/blog/bathroom-cold-measures/` `/blog/handrail-height/` |
| お問い合わせ | `/contact/` → `/contact/confirm/` → `/contact/thanks/` |
| プライバシーポリシー | `/privacy-policy/` |
| 検索結果 | `/search/?s=キーワード` |
| 404 | `/404.html` |

## 注意点

- リンク・画像は相対パスで出力しているため、サブディレクトリに置いても動きます。ディレクトリ型 URL のため、ファイルを直接開く（file://）のではなく、Web サーバー経由で確認してください（例：`python -m http.server`）。
- `404.html` だけは、どの階層の URL でも表示されるようにサイトルート基準の絶対パス（`/css/...`）です。サイトルート以外に置く場合は `build.js` の 404 の `root` を変更してください。
- canonical / OGP の URL は仮ドメイン `https://aozora-reform.example/` です。公開時は `data/site.json` の `url` を変更してください。
- お問い合わせフォームはデモです。入力値はブラウザの sessionStorage にだけ保持し、どこにも送信しません。
- サイト内検索は、ビルド時に作った索引をページに埋め込み、ブラウザ内で検索しています。
- `images/` の写真はカンプの仮イラストに合わせて生成したダミーです。同じファイル名で差し替えてください（推奨サイズは表示サイズの2倍：メインビジュアル 942×760、サービス 760×500、施工事例 1024×640、会社 1020×600、ブログ 1868×600）。
