# data-src

データ生成スクリプト（`scripts/`）が参照する、外部の公開データのスナップショット。

## abr-town-152021.csv

町内会名の読み（検索用のふりがな）を付けるために使う、新潟県長岡市（全国地方公共団体コード 152021）の町字マスター。

- 出典：デジタル庁「アドレス・ベース・レジストリ」町字マスター（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）
  <https://dataset.address-br.digital.go.jp/>
- 取得元：[code4fukui/address-japan](https://github.com/code4fukui/address-japan) が CSV 化したもの
  `https://raw.githubusercontent.com/code4fukui/address-japan/main/data/150002/152021/town.csv`
- 町名は頻繁に変わらないため、取り込み時に毎回は取得せず、このスナップショットを使う。更新するときは上記 URL から取り直す。
