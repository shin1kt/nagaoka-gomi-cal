import type { TownEntry } from '../shared/types.ts';
import { isPhoneticQuery, looseKey } from './romaji.ts';

const KANJI_NUM: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };

function kanjiToNumber(s: string): string {
  // 十〜九十九まで（丁目に十分）
  let n = 0;
  let cur = 0;
  for (const ch of s) {
    const v = KANJI_NUM[ch];
    if (v === 10) {
      n += (cur || 1) * 10;
      cur = 0;
    } else cur = v;
  }
  return String(n + cur);
}

/** 表記ゆれを吸収した比較用文字列（全角→半角、漢数字の丁目→数字、ケ/ヶ 統一、空白除去） */
export function normalizeName(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[一二三四五六七八九十]+(?=丁目)/g, kanjiToNumber)
    .replace(/丁目/g, '')
    .replace(/[ヶヵ]/g, 'ケ')
    .replace(/[\s〜~－-]+/g, (m) => (/\s/.test(m) ? '' : '~'));
}

/** 丁目・番号・付記を除いた町名部分（例: 青葉台1~5 → 青葉台） */
export function baseName(s: string): string {
  return normalizeName(s).replace(/[0-9~・、,()].*$/, '');
}

export interface TownHit {
  town: TownEntry;
  score: number;
}

/**
 * 町内会を検索する。
 * - 入力が町内会名を含む（住所をそのまま入れた）場合もヒットさせる
 * - 漢字を含まない入力は読み（ローマ字・かな）の前方一致でも探す
 * - 町名が完全一致 > 前方一致・読みの前方一致 > 部分一致 の順（同順位は読み順）
 */
const keyCache = new Map<string, string>();
const readingKey = (kana: string) => {
  let k = keyCache.get(kana);
  if (k === undefined) keyCache.set(kana, (k = looseKey(kana)));
  return k;
};

export function searchTowns(towns: TownEntry[], query: string, limit = 60): TownEntry[] {
  const q = normalizeName(query);
  if (!q) return [];
  // 漢字を含まない入力は読み（ローマ字・かな）でも探す。例: j / じょ → 城内町
  const phonetic = isPhoneticQuery(query) ? looseKey(query) : '';
  const hits: TownHit[] = [];
  for (const t of towns) {
    const name = normalizeName(t.town);
    const base = baseName(t.town);
    let score = 0;
    if (base === q || name === q) score = 4;
    else if (name.startsWith(q)) score = 3;
    else if (base.length >= 2 && q.includes(base)) score = 2;
    else if (name.includes(q)) score = 1;
    else if (normalizeName(t.region) === q) score = 1;
    if (phonetic && t.kana && readingKey(t.kana).startsWith(phonetic)) score = Math.max(score, 3);
    if (score) hits.push({ town: t, score });
  }
  return hits
    .sort(
      (a, b) =>
        b.score - a.score || (a.town.kana ?? a.town.town).localeCompare(b.town.kana ?? b.town.town, 'ja'),
    )
    .slice(0, limit)
    .map((h) => h.town);
}
