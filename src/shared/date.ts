/** 日付はすべて端末ローカル（JST 前提）の YYYY-MM-DD 文字列で扱う */

export function toIsoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return toIsoDate(new Date(y, m - 1, d + n));
}

/** 年度（4月始まり） */
export function fiscalYearOf(iso: string): number {
  const [y, m] = iso.split('-').map(Number);
  return m >= 4 ? y : y - 1;
}

export const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'] as const;

export function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

/** 12/7（月） */
export function formatShort(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${m}/${d}（${WEEKDAYS[weekdayOf(iso)]}）`;
}

export interface YearMonth {
  year: number;
  month: number; // 1-12
}

export function shiftMonth({ year, month }: YearMonth, n: number): YearMonth {
  const i = year * 12 + (month - 1) + n;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
}

export const ymIndex = ({ year, month }: YearMonth) => year * 12 + month - 1;

/** 日曜始まりの月カレンダー。空セルは null */
export function monthGrid({ year, month }: YearMonth): (string | null)[][] {
  const first = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  const cells: (string | null)[] = Array(first).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toIsoDate(new Date(year, month - 1, d)));
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
