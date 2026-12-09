/**
 * 長岡市のオープンデータを取得し、public/data と public/ics を更新する。
 *   npm run data:update
 * 市のファイルは年度が変わっても同名で上書きされるため、年度別ディレクトリに保存して旧年度も残す。
 * 内容に変化がなければファイルを書き換えない（CI で無意味なコミットを防ぐ）。
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { buildIcs } from './lib/ics.ts';
import { parseCalendarCsv, type ParsedCalendar } from './lib/parseCalendar.ts';
import { parseTownsCsv } from './lib/parseTowns.ts';
import { attachReadings, indexAbr, loadTokenizer } from './lib/readings.ts';
import { SOURCE_PAGE_URL, extractCsvLinks } from './lib/source.ts';
import type { AreasFile, CalendarFile, DataIndex } from '../src/shared/types.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'public/data');
const ICS_DIR = path.join(ROOT, 'public/ics');

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`取得失敗 ${res.status}: ${url}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  // 存在しないファイルでも 200 で HTML を返すことがあるため検査する
  const head = new TextDecoder().decode(buf.slice(0, 200)).trimStart();
  if (url.endsWith('.csv') && (head.startsWith('<') || head.startsWith('<?xml'))) {
    throw new Error(`CSV ではなく HTML が返されました: ${url}`);
  }
  return buf;
}

/** JSON を整形して書く。内容が同じなら書かない。書いたら true */
async function writeIfChanged(file: string, content: string): Promise<boolean> {
  if (existsSync(file) && (await readFile(file, 'utf8')) === content) return false;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
  return true;
}
// 配列は 1 行にまとめ、差分を読みやすく・サイズを小さくする
const json = (v: unknown) =>
  JSON.stringify(v, null, 1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (_, inner: string) => `[${inner.replace(/,\s+/g, ',')}]`) + '\n';

async function main() {
  console.log(`取得: ${SOURCE_PAGE_URL}`);
  const html = new TextDecoder().decode(await fetchBytes(SOURCE_PAGE_URL));
  const links = extractCsvLinks(html);
  console.log(`カレンダー CSV: ${links.calendarCsvUrls.length} 件`);

  const parsed: ParsedCalendar[] = [];
  for (const url of links.calendarCsvUrls) {
    parsed.push(parseCalendarCsv(new TextDecoder().decode(await fetchBytes(url))));
  }
  const fiscalYears = new Set(parsed.map((p) => p.file.fiscalYear));
  if (fiscalYears.size !== 1) throw new Error(`地区ごとに年度が異なります: ${[...fiscalYears].join(',')}`);
  const fiscalYear = [...fiscalYears][0];
  const ids = new Set(parsed.map((p) => p.meta.id));
  if (ids.size !== parsed.length) throw new Error('地区 ID が重複しています');

  const parsedTowns = parseTownsCsv(await fetchBytes(links.townsCsvUrl), ids);
  console.log(`年度: ${fiscalYear} / 町内会: ${parsedTowns.length} 件`);

  // 検索用の読み（町字マスターのスナップショット + 辞書）
  const abr = indexAbr(await readFile(path.join(ROOT, 'data-src/abr-town-152021.csv'), 'utf8'));
  const readings = attachReadings(parsedTowns, abr, await loadTokenizer());
  const towns = readings.towns;
  console.log(
    `読み: 町字マスター ${readings.fromAbr} 件 / 辞書 ${readings.fromDictionary} 件 / なし ${readings.none} 件`,
  );

  let changed = false;
  const yearDir = path.join(DATA_DIR, String(fiscalYear));
  const areas: AreasFile = {
    fiscalYear,
    calendars: parsed.map((p) => p.meta).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })),
    towns,
  };
  changed = (await writeIfChanged(path.join(yearDir, 'areas.json'), json(areas))) || changed;
  for (const p of parsed) {
    if (p.unresolvedSkips.length > 0) {
      // 収集方式が変わった可能性。注意書きを出さないだけなので停止はしない
      console.warn(`⚠️ ${p.meta.name}: 休みの判定ルールを割り出せない品目 ${p.unresolvedSkips.join(', ')}（注意書きは出しません）`);
    }
    changed = (await writeIfChanged(path.join(yearDir, 'calendars', `${p.meta.id}.json`), json(p.file))) || changed;
  }

  // 取り込み済みの全年度
  const years = (await readdir(DATA_DIR, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && /^\d{4}$/.test(d.name))
    .map((d) => Number(d.name))
    .sort((a, b) => b - a);

  const indexPath = path.join(DATA_DIR, 'index.json');
  const prev: DataIndex | null = existsSync(indexPath) ? JSON.parse(await readFile(indexPath, 'utf8')) : null;
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
  const index: DataIndex = {
    fiscalYears: years,
    source: {
      pageUrl: SOURCE_PAGE_URL,
      license: 'CC BY',
      attribution: '長岡市「地域別ごみ収集カレンダー」',
    },
    updatedAt: changed || !prev ? today : prev.updatedAt,
  };
  await writeIfChanged(indexPath, json(index));

  // iCal：地区ごとに全年度分をまとめる（年度切替をまたいで購読できるように）。
  // 生成処理の変更も反映するため毎回作り、内容が同じなら書き換えない
  {
    const dtstamp = index.updatedAt.replace(/-/g, '') + 'T000000Z';
    for (const id of ids) {
      const files: CalendarFile[] = [];
      for (const y of years) {
        const f = path.join(DATA_DIR, String(y), 'calendars', `${id}.json`);
        if (existsSync(f)) files.push(JSON.parse(await readFile(f, 'utf8')));
      }
      files.reverse();
      await writeIfChanged(path.join(ICS_DIR, `${id}.ics`), buildIcs(files, dtstamp));
      await writeIfChanged(path.join(ICS_DIR, 'en', `${id}.ics`), buildIcs(files, dtstamp, 'en'));
    }
  }

  console.log(changed ? '✅ データを更新しました' : '変更はありません');
}

main().catch((e) => {
  console.error('❌', e instanceof Error ? e.message : e);
  process.exit(1);
});
