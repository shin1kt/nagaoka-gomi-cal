/**
 * ごみ品目の定義。データ取り込みスクリプトとフロントで共有する。
 * csvColumn は市の CSV ヘッダと完全一致させること（未知の列は取り込み時にエラーになる）。
 * bg/fg は文字とのコントラスト 4.5:1 以上を保つ組み合わせ。
 * en は英語表示用（short はカレンダーのセルに収まる 8 文字以内）。
 */
export const CATEGORIES = [
  { key: 'namagomi', csvColumn: '生ごみ', label: '生ごみ', short: '生ごみ', bg: '#2e7d32', fg: '#ffffff', en: { short: 'Food', label: 'Food waste' } },
  { key: 'moyasu', csvColumn: '燃やすごみ', label: '燃やすごみ', short: '燃える', bg: '#d32f2f', fg: '#ffffff', en: { short: 'Burn', label: 'Burnable waste' } },
  { key: 'funen', csvColumn: '燃やさないごみ', label: '燃やさないごみ', short: '不燃', bg: '#1565c0', fg: '#ffffff', en: { short: 'Non-burn', label: 'Non-burnable waste' } },
  { key: 'bin', csvColumn: 'びん・缶・ペットボトル', label: 'びん・缶・ペットボトル', short: 'びん缶', bg: '#80deea', fg: '#00474f', en: { short: 'Cans', label: 'Bottles, cans & PET bottles' } },
  { key: 'koshi', csvColumn: '新聞、雑誌・チラシ、段ボール', label: '新聞、雑誌・チラシ、段ボール', short: '古紙', bg: '#6d4c41', fg: '#ffffff', en: { short: 'Paper', label: 'Newspapers, magazines & cardboard' } },
  { key: 'yugai', csvColumn: 'スプレー缶・発火物・有害物', label: 'スプレー缶・発火物・有害物', short: '有害', bg: '#6a1b9a', fg: '#ffffff', en: { short: 'Hazard', label: 'Spray cans, lighters & hazardous waste' } },
  { key: 'furugi', csvColumn: '古着・古布', label: '古着・古布', short: '古布', bg: '#f8bbd0', fg: '#880e4f', en: { short: 'Cloth', label: 'Used clothing & fabric' } },
  { key: 'pura', csvColumn: 'プラスチック容器包装材', label: 'プラスチック容器包装材', short: 'プラ', bg: '#ffe066', fg: '#5c4500', en: { short: 'Plastic', label: 'Plastic containers & packaging' } },
  { key: 'edaha', csvColumn: '枝葉・草', label: '枝葉・草', short: '枝葉', bg: '#c5e1a5', fg: '#1b5e20', en: { short: 'Yard', label: 'Branches, leaves & grass' } },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]['key'];

export const CATEGORY_BY_KEY: Record<CategoryKey, (typeof CATEGORIES)[number]> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c]),
) as Record<CategoryKey, (typeof CATEGORIES)[number]>;
