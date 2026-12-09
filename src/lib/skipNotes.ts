import type { CategoryKey } from '../shared/categories.ts';
import type { SkipEntry } from '../shared/types.ts';

/** 注意書き 1 行分：理由と休止の終わりが同じ品目をまとめたもの */
export interface SkipNote {
  keys: CategoryKey[];
  /** 表示する理由（winter は冬に終わる休止期間） */
  reason?: 'fifth' | 'newYear' | 'winter' | 'season';
  /** 休止期間のとき、休止が続く最後の月（1〜12） */
  untilMonth?: number;
}

/** 冬の休止とみなす、休止が終わる月 */
const WINTER_END_MONTHS = [12, 1, 2, 3, 4];

export function groupSkips(entries: SkipEntry[] = []): SkipNote[] {
  const notes = new Map<string, SkipNote>();
  for (const e of entries) {
    const untilMonth = e.reason === 'season' && e.until ? Number(e.until.slice(5, 7)) : undefined;
    const reason =
      e.reason === 'season' ? (untilMonth && WINTER_END_MONTHS.includes(untilMonth) ? 'winter' : 'season') : e.reason;
    const id = `${reason ?? ''}|${untilMonth ?? ''}`;
    const note = notes.get(id);
    if (note) note.keys.push(e.k);
    else notes.set(id, { keys: [e.k], reason, untilMonth });
  }
  return [...notes.values()];
}
