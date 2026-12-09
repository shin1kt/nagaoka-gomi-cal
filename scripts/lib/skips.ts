/**
 * 「いつもなら収集日なのに、その日は収集がない」日を検出する。
 *
 * 品目ごとに 1 年度分の収集日から「毎週◯曜」「第 n ◯曜」のルールを割り出し、
 * ルール上は収集日なのにデータに無い日を拾う。ルールはコードに固定せず毎回データから作る。
 * - 3 回以上続けて休み → 休止期間（season）。注意書きは休止に入った最初の週だけ出す
 * - 12/29〜1/3 → 年末年始（newYear）
 * - 月の第5週 → fifth
 * - どれにも当たらない → 理由なし
 * ルールが割り出せない品目は判定しない（誤った注意を出さない）。呼び出し側でログに出す。
 */
import { CATEGORIES, type CategoryKey } from '../../src/shared/categories.ts';
import { addDays } from '../../src/shared/date.ts';
import type { SkipEntry } from '../../src/shared/types.ts';

/** 該当する日のうち、これ以上の割合で収集していればルールとみなす */
const RULE_RATIO = 0.6;
/** ルールとみなす最小の収集回数（第5週のような少数の偶然を拾わない） */
const RULE_MIN_HITS = 4;
/** 連続でこの回数以上休みなら休止期間 */
const SEASON_MIN_RUN = 3;
/** ルール外の収集日がこの割合を超えたら、ルールを割り出せなかったとみなす */
const MAX_UNCOVERED_RATIO = 0.2;

const weekday = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};
/** 月の第 n 週（1 日〜7 日が第1週） */
export const nthOfMonth = (iso: string) => Math.floor((Number(iso.slice(8)) - 1) / 7) + 1;
const isNewYear = (iso: string) => {
  const md = iso.slice(5);
  return md >= '12-29' || md <= '01-03';
};

export interface SkipResult {
  /** YYYY-MM-DD → その日に休みになる品目 */
  skipped: Record<string, SkipEntry[]>;
  /** 収集日はあるが、ルールを割り出せなかった品目 */
  unresolved: CategoryKey[];
}

/**
 * @param dates 対象期間の全日付（昇順、1 年度分）
 * @param days 収集日 → 品目
 */
export function detectSkips(dates: string[], days: Record<string, CategoryKey[]>): SkipResult {
  const skipped: Record<string, SkipEntry[]> = {};
  const unresolved: CategoryKey[] = [];

  for (const { key } of CATEGORIES) {
    const hit = new Set(dates.filter((d) => days[d]?.includes(key)));
    if (hit.size === 0) continue;

    // ルールの割り出し：曜日ごとに「毎週」、ダメなら「第 n 週」
    const isRule: ((d: string) => boolean)[] = [];
    for (let w = 0; w < 7; w++) {
      const ofWeekday = dates.filter((d) => weekday(d) === w);
      const hits = ofWeekday.filter((d) => hit.has(d)).length;
      if (hits >= RULE_MIN_HITS && hits >= ofWeekday.length * RULE_RATIO) {
        isRule.push((d) => weekday(d) === w);
        continue;
      }
      for (let n = 1; n <= 5; n++) {
        const ofNth = ofWeekday.filter((d) => nthOfMonth(d) === n);
        const h = ofNth.filter((d) => hit.has(d)).length;
        if (h >= RULE_MIN_HITS && h >= ofNth.length * RULE_RATIO) {
          isRule.push((d) => weekday(d) === w && nthOfMonth(d) === n);
        }
      }
    }
    const expected = dates.filter((d) => isRule.some((f) => f(d)));
    const uncovered = [...hit].filter((d) => !expected.includes(d)).length;
    if (isRule.length === 0 || uncovered > hit.size * MAX_UNCOVERED_RATIO) {
      unresolved.push(key);
      continue;
    }

    // ルール上の収集日を順に見て、続けて休みの区間ごとに分類する
    const add = (d: string, e: SkipEntry) => (skipped[d] ??= []).push(e);
    for (let i = 0; i < expected.length; ) {
      if (hit.has(expected[i])) {
        i++;
        continue;
      }
      let j = i;
      while (j < expected.length && !hit.has(expected[j])) j++;
      const run = expected.slice(i, j);
      if (run.length >= SEASON_MIN_RUN) {
        const until = run[run.length - 1].slice(0, 7);
        const firstWeekEnd = addDays(run[0], 6);
        for (const d of run) if (d <= firstWeekEnd) add(d, { k: key, reason: 'season', until });
      } else {
        for (const d of run) {
          add(d, isNewYear(d) ? { k: key, reason: 'newYear' } : nthOfMonth(d) === 5 ? { k: key, reason: 'fifth' } : { k: key });
        }
      }
      i = j;
    }
  }
  // 日付順に並べて出力の差分を読みやすくする
  const sorted = Object.fromEntries(Object.entries(skipped).sort(([a], [b]) => a.localeCompare(b)));
  return { skipped: sorted, unresolved };
}
