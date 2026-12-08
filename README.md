# 長岡市ごみカレンダー

新潟県長岡市が公開している「地域別ごみ収集カレンダー」のオープンデータを、スマホで見やすく表示する Web アプリです。

**▶ アプリを開く：<https://shin1kt.github.io/nagaoka-gomi-cal/>**

- 町名（漢字・かな・ローマ字の頭文字。例：「j」「じょ」で城内町）・地域の一覧・現在地から地域を選択（複数地域はタブで切り替え）
- 今日・明日の収集品目と、色分けした月カレンダーを表示
- 地域ごとの iCal（.ics）を配信。Google カレンダー等に URL で登録すると自動で更新されます
- 日本語・英語に対応（ブラウザの言語設定に合わせて表示、ヘッダで切替）

> 進捗は [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) を参照してください。

## 構成

サーバー・DB は使わない静的サイトです（GitHub Pages）。

- `scripts/`：市のサイトから CSV を取得し、`public/data/`（JSON）と `public/ics/`（iCal）を生成
- `src/`：Vite + Preact + TypeScript のフロントエンド
- GitHub Actions：週 1 回データを確認し、変更があればコミットしてデプロイ

## 開発

```sh
npm ci
npm run dev           # 開発サーバー
npm test              # テスト
npm run build         # 本番ビルド（dist/）
npm run data:update   # 市のオープンデータを取得して public/ を更新
```

### データの手動更新

GitHub Actions が止まっている場合（60 日間リポジトリに動きがないと定期実行が停止されます）は、
Actions タブの「データ更新」を手動実行するか、ローカルで `npm run data:update` を実行して `public/` の変更をコミットしてください。

## データの出典

このアプリは以下のデータを加工して利用しています。

- 長岡市「地域別ごみ収集カレンダー」（[CC BY](https://creativecommons.org/licenses/by/4.0/deed.ja)）
  <https://www.city.nagaoka.niigata.jp/shisei/cate10/kankyo/19.html>

`public/data/`・`public/ics/`・`tests/fixtures/` のデータは上記を元にしています。

町内会名の読み（検索用）には以下を加工して利用しています。一部は形態素解析辞書による推定です。

- デジタル庁「アドレス・ベース・レジストリ」町字マスター（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）
  <https://dataset.address-br.digital.go.jp/>（[code4fukui/address-japan](https://github.com/code4fukui/address-japan) による CSV 版を `data-src/` に保存）
収集日の正確な情報は長岡市の公式情報をご確認ください。

## ライセンス

ソースコードは [MIT License](./LICENSE) です（上記の市データを除く）。
