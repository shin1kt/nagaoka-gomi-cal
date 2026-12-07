import { parse } from 'csv-parse/sync';
import { CATEGORIES, type CategoryKey } from '../../src/shared/categories.ts';
import { calendarIdFromName, parseCalendarName } from '../../src/shared/areaId.ts';
import type { CalendarFile, CalendarMeta } from '../../src/shared/types.ts';

const FIXED_COLUMNS = ['地区', '年月日', '月', '第n週', '曜日'];
const MARK = '○';

export interface ParsedCalendar {
  meta: CalendarMeta;
  file: CalendarFile;
}

/** 年度（4月始まり）を返す */
export function fiscalYearOf(isoDate: string): number {
  const [y, m] = isoDate.split('-').map(Number);
  return m >= 4 ? y : y - 1;
}

function toIsoDate(raw: string): string {
  const m = raw.trim().match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) throw new Error(`日付形式が不正です: ${raw}`);
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

/** 地区別カレンダー CSV（UTF-8）を解析する */
export function parseCalendarCsv(text: string): ParsedCalendar {
  const rows: string[][] = parse(text.replace(/^﻿/, ''), { skip_empty_lines: true, relax_column_count: false });
  const [header, ...body] = rows;
  if (!header || body.length === 0) throw new Error('CSV が空です');

  FIXED_COLUMNS.forEach((col, i) => {
    if (header[i] !== col) throw new Error(`列 ${i + 1} が「${col}」ではありません: ${header[i]}`);
  });
  const categoryKeys: CategoryKey[] = header.slice(FIXED_COLUMNS.length).map((col) => {
    const cat = CATEGORIES.find((c) => c.csvColumn === col.trim());
    if (!cat) throw new Error(`未知の品目列です（src/shared/categories.ts に追加してください）: ${col}`);
    return cat.key;
  });

  const name = body[0][0].trim();
  const id = calendarIdFromName(name);
  const days: Record<string, CategoryKey[]> = {};
  const fiscalYears = new Set<number>();

  for (const row of body) {
    if (row[0].trim() !== name) throw new Error(`1 ファイルに複数の地区が含まれています: ${name}, ${row[0]}`);
    const date = toIsoDate(row[1]);
    fiscalYears.add(fiscalYearOf(date));
    const items = categoryKeys.filter((_, i) => {
      const v = row[FIXED_COLUMNS.length + i].trim();
      if (v !== '' && v !== MARK) throw new Error(`${date}: 想定外の値「${v}」`);
      return v === MARK;
    });
    if (items.length > 0) days[date] = items;
  }
  if (fiscalYears.size !== 1) throw new Error(`${name}: 複数年度のデータが含まれています: ${[...fiscalYears].join(',')}`);
  const fiscalYear = [...fiscalYears][0];

  return {
    meta: { id, name, region: parseCalendarName(name).region },
    file: { id, name, fiscalYear, days },
  };
}
