# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

長岡市のごみ収集カレンダー（オープンデータ CSV）を取り込み、スマホ向けに表示する静的 Web アプリ。要件は `specs.md`、実装方針・フェーズ・データ設計は `IMPLEMENTATION_PLAN.md` を参照（作業前に必ず確認し、進捗に応じてチェックボックスを更新する）。

## コマンド

```sh
npm run dev                         # 開発サーバー
npm run build                       # 型チェック + 本番ビルド（dist/）
npm test                            # Vitest 全件
npx vitest run -t "カレンダー CSV"  # テスト名で絞り込み
npm run typecheck                   # 型チェックのみ（src / scripts / tests 共通の tsconfig）
npm run data:update                 # 市サイトから取得して public/data, public/ics を再生成（内容が同じなら書き換えない）
```

## 運用ルール

- CLAUDE.md・README・計画書などのドキュメントとコミットメッセージは**日本語**で書く。
- **公開リポジトリ**になる。個人情報・シークレット・取得時の一時ファイルはコミットしない。
- **画面実装の前に /design でモックを作り、その時点で作業を止めてユーザーの確認を得る**（specs.md の指示）。
- サーバー・DB は使わない。データ処理はすべてビルド時（scripts/ と GitHub Actions）で行い、静的ファイルとして配信する（GitHub Pages）。

## アーキテクチャの要点

- `scripts/update-data.ts`：市サイトから CSV を取得 → `public/data/index.json`・`public/data/{年度}/areas.json`・`public/data/{年度}/calendars/{地区ID}.json`、地区別 iCal（`public/ics/{地区ID}.ics`、全年度まとめ）を生成。解析処理は `scripts/lib/` に分離し、`tests/fixtures/` の実データでテストする。
- GitHub Actions：`update-data.yml`（週 1 cron）が差分をコミットした後、`deploy.yml` を `gh workflow run` で起動する（`GITHUB_TOKEN` の push では他ワークフローが起動しないため）。
- 形式変更（未知の品目列・未知の地域・HTML が返る等）は**エラーで停止**させ、壊れたデータを公開しない方針。
- フロント（Vite + Preact）：`src/app.tsx` がハッシュ（`#/setup`, `#/export`）で 3 画面を切替。`src/lib/` に データ取得（`data.ts`、`document.baseURI` 相対で `data/` `ics/` を読む）・町名検索（`search.ts`）・位置情報（`geo.ts`、国土地理院逆ジオコーダ）・設定保存（`storage.ts`）。選択地域は localStorage に地区 ID で保存するため、**地区 ID（`nagaoka-1` 等）は変更しない**。
- PWA：`public/manifest.webmanifest`・`public/sw.js`（常にネットワーク優先、失敗時のみキャッシュ。`.ics` と外部通信は対象外。本番ビルドのみ登録）。「ホーム画面に追加」は `src/lib/install.ts`（`beforeinstallprompt` は描画前の `initInstallPrompt()` で捕まえる）。sw.js のキャッシュ方式を変えるときは `CACHE` の版を上げる。
- 多言語（ja / en）：画面の文言はすべて `src/i18n.ts` の辞書（`useI18n()` の `t`）から取る。ja に足したキーは en にも必須（型で強制）。品目の英語名は `categories.ts` の `en`、地域名の英語は `areaId.ts`。言語は 保存値 > ブラウザ言語 > 日本語。iCal は `public/ics/{id}.ics`（日本語）と `public/ics/en/{id}.ics`（英語）を生成。
- 町名の読み検索：`update-data.ts` が町内会ごとに `kana`（ひらがな）を付けて `areas.json` に出力（`scripts/lib/readings.ts`）。読みは `data-src/abr-town-152021.csv`（デジタル庁 町字マスターのスナップショット）を優先し、無いものは kuromoji の辞書で補完（誤読ありうる）。フロントは `src/lib/romaji.ts` の `looseKey()` でローマ字・かなの表記ゆれを吸収して前方一致。漢字を含む入力は従来の名前検索のみ。
- 休みの注意書き：`scripts/lib/skips.ts` が品目ごとの収集ルール（毎週◯曜・第 n ◯曜）を毎回データから割り出し、ルール上は収集日なのに休みの日を `calendars/{id}.json` の `skipped` に出す（理由：第5週・年末年始・休止期間。休止期間は最初の週だけ）。ルールを割り出せない品目は警告ログのみで判定しない。表示は `Main.tsx` の `SkipNotes`（まとめ方は `src/lib/skipNotes.ts`）。
- `src/shared/` はフロントとスクリプトで共有：品目定義（CSV 列名・キー・短縮名・色）は `categories.ts`、地区名 → ID の正規化は `areaId.ts`、JSON の型は `types.ts`。

## オープンデータの落とし穴（調査済み）

- CSV の URL はページ相対 `https://www.city.nagaoka.niigata.jp/shisei/cate10/kankyo/file/19-XXu.csv`（`/shisei/opendata/...` ではない）。番号はハードコードせず公開ページ HTML から抽出する（`19-09` は欠番）。
- カレンダー CSV（`u` 付き）は UTF-8・1 行 1 日・収集日は `○`。祝日振替は反映済み。日付は `2026/4/1` 形式。
- 町内会対応表 `19-00.csv` は **CP932 のみ**。地区表記が `長岡-５`（全角数字・「地域」なし）で、カレンダー CSV の `長岡地域-1` と異なるため正規化が必要。町内会名に `１～５` のような丁目範囲があり、同一町内会が複数地区に属することもある。
- 郵便番号検索は**見送り**（市データに郵便番号がなく、日本郵便のデータも 2026-12 時点で取得できなかったため）。
- 市のファイルは年度が変わっても同じファイル名で上書きされる。旧年度データはリポジトリ側で年度別に保持する。
- ライセンスは CC BY。アプリと README に出典表示を必ず入れる。
