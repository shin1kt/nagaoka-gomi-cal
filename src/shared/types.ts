import type { CategoryKey } from './categories.ts';

/** public/data/index.json */
export interface DataIndex {
  /** 取り込み済みの年度（新しい順） */
  fiscalYears: number[];
  source: { pageUrl: string; license: string; attribution: string };
  /** 市データの内容が最後に変わった日（YYYY-MM-DD） */
  updatedAt: string;
}

export interface CalendarMeta {
  /** 地区 ID（例: nagaoka-1, mishima）。localStorage に保存されるので不変 */
  id: string;
  /** 表示名（例: 長岡地域-1） */
  name: string;
  /** 地域名（例: 長岡） */
  region: string;
}

export interface TownEntry {
  /** 対応表上の地域名（例: 越路） */
  region: string;
  /** 町内会名（例: 青葉台１～５） */
  town: string;
  calendarIds: string[];
  /** 読み（ひらがな、検索用）。町字マスター由来を優先し、無ければ辞書で補完。付かない場合は省略 */
  kana?: string;
}

/** public/data/{fiscalYear}/areas.json */
export interface AreasFile {
  fiscalYear: number;
  calendars: CalendarMeta[];
  towns: TownEntry[];
}

/** public/data/{fiscalYear}/calendars/{id}.json */
export interface CalendarFile {
  id: string;
  name: string;
  fiscalYear: number;
  /** YYYY-MM-DD → 収集品目（収集のない日は含めない） */
  days: Record<string, CategoryKey[]>;
  /**
   * いつもなら収集日なのに休みの日 → 品目（scripts/lib/skips.ts が収集日から割り出す）。
   * 休止期間（season）は休止に入った最初の週だけ載せる。古いデータには無いことがある
   */
  skipped?: Record<string, SkipEntry[]>;
}

export interface SkipEntry {
  k: CategoryKey;
  /** fifth: 第5週 / newYear: 年末年始 / season: 休止期間。無ければ理由不明 */
  reason?: 'fifth' | 'newYear' | 'season';
  /** season のとき、休止が続く最後の月（YYYY-MM） */
  until?: string;
}
