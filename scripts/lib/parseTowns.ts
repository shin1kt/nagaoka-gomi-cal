import { parse } from 'csv-parse/sync';
import iconv from 'iconv-lite';
import { calendarIdFromName } from '../../src/shared/areaId.ts';
import type { TownEntry } from '../../src/shared/types.ts';

/**
 * 町内会対応表（19-00.csv、CP932）を解析する。
 * 同じ町内会が複数の地区に属する場合は calendarIds にまとめる。
 */
export function parseTownsCsv(buf: Uint8Array, knownCalendarIds: Set<string>): TownEntry[] {
  const text = iconv.decode(Buffer.from(buf), 'cp932');
  const rows: string[][] = parse(text, { skip_empty_lines: true, relax_column_count: true });
  const [header, ...body] = rows;
  if (header[0] !== '地域名' || header[1] !== '町内会名') {
    throw new Error(`町内会対応表のヘッダが想定と異なります: ${header.join(',')}`);
  }

  const map = new Map<string, TownEntry>();
  for (const row of body) {
    const [region, town, calName] = row.map((v) => (v ?? '').trim());
    if (!region && !town) continue;
    if (!town || !calName) throw new Error(`町内会対応表の行が不完全です: ${row.join(',')}`);
    const id = calendarIdFromName(calName);
    if (!knownCalendarIds.has(id)) throw new Error(`対応表の地区「${calName}」(${id}) のカレンダーがありません`);
    const key = `${region}\t${town}`;
    const entry = map.get(key) ?? { region, town, calendarIds: [] };
    if (!entry.calendarIds.includes(id)) entry.calendarIds.push(id);
    map.set(key, entry);
  }
  return [...map.values()];
}
