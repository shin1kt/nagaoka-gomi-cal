/**
 * ごみ品目の定義。データ取り込みスクリプトとフロントで共有する。
 * csvColumn は市の CSV ヘッダと完全一致させること（未知の列は取り込み時にエラーになる）。
 */
export const CATEGORIES = [
  { key: 'namagomi', csvColumn: '生ごみ', label: '生ごみ', short: '生ごみ', color: '#43a047' },
  { key: 'moyasu', csvColumn: '燃やすごみ', label: '燃やすごみ', short: '燃える', color: '#e53935' },
  { key: 'funen', csvColumn: '燃やさないごみ', label: '燃やさないごみ', short: '不燃', color: '#1e88e5' },
  { key: 'bin', csvColumn: 'びん・缶・ペットボトル', label: 'びん・缶・ペットボトル', short: 'びん缶', color: '#00acc1' },
  { key: 'koshi', csvColumn: '新聞、雑誌・チラシ、段ボール', label: '新聞、雑誌・チラシ、段ボール', short: '古紙', color: '#8d6e63' },
  { key: 'yugai', csvColumn: 'スプレー缶・発火物・有害物', label: 'スプレー缶・発火物・有害物', short: '有害', color: '#8e24aa' },
  { key: 'furugi', csvColumn: '古着・古布', label: '古着・古布', short: '古布', color: '#d81b60' },
  { key: 'pura', csvColumn: 'プラスチック容器包装材', label: 'プラスチック容器包装材', short: 'プラ', color: '#f9a825' },
  { key: 'edaha', csvColumn: '枝葉・草', label: '枝葉・草', short: '枝葉', color: '#7cb342' },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]['key'];

export const CATEGORY_BY_KEY: Record<CategoryKey, (typeof CATEGORIES)[number]> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c]),
) as Record<CategoryKey, (typeof CATEGORIES)[number]>;
