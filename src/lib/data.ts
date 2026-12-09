import type { CategoryKey } from '../shared/categories.ts';
import type { AreasFile, CalendarFile, DataIndex, SkipEntry } from '../shared/types.ts';

/** ビルドの base（./）に対する相対パスで静的データを読む */
const url = (path: string) => new URL(path, document.baseURI).toString();

const cache = new Map<string, Promise<unknown>>();

function fetchJson<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    const p = fetch(url(path)).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${path}`);
      return r.json();
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path) as Promise<T>;
}

export const loadIndex = () => fetchJson<DataIndex>('data/index.json');
export const loadAreas = (fiscalYear: number) => fetchJson<AreasFile>(`data/${fiscalYear}/areas.json`);

export type Days = Record<string, CategoryKey[]>;
export type Skipped = Record<string, SkipEntry[]>;

export interface CalendarData {
  days: Days;
  /** いつもなら収集日なのに休みの日 */
  skipped: Skipped;
}

/** 地区のカレンダーを全年度分まとめて読む（ある年度に存在しない地区は飛ばす） */
export async function loadCalendarDays(id: string, fiscalYears: number[]): Promise<CalendarData> {
  const files = (
    await Promise.all(fiscalYears.map((y) => fetchJson<CalendarFile>(`data/${y}/calendars/${id}.json`).catch(() => null)))
  ).filter((f): f is CalendarFile => f !== null);
  return {
    days: Object.assign({}, ...files.map((f) => f.days)),
    skipped: Object.assign({}, ...files.map((f) => f.skipped ?? {})),
  };
}

/** 購読用 iCal。英語版は ics/en/ 以下 */
export const icsUrl = (id: string, lang: 'ja' | 'en' = 'ja') => url(lang === 'en' ? `ics/en/${id}.ics` : `ics/${id}.ics`);
