import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calendarIdFromName, parseCalendarName } from '../src/shared/areaId.ts';
import { buildIcs } from '../scripts/lib/ics.ts';
import { fiscalYearOf, parseCalendarCsv } from '../scripts/lib/parseCalendar.ts';
import { parseTownsCsv } from '../scripts/lib/parseTowns.ts';
import { extractCsvLinks } from '../scripts/lib/source.ts';
import { detectSkips } from '../scripts/lib/skips.ts';
import { addDays } from '../src/shared/date.ts';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));

describe('地区名の正規化', () => {
  it.each([
    ['長岡地域-1', 'nagaoka-1'],
    ['長岡-５', 'nagaoka-5'],
    ['中之島-1', 'nakanoshima-1'],
    ['三島地域', 'mishima'],
    ['三島', 'mishima'],
  ])('%s → %s', (raw, id) => expect(calendarIdFromName(raw)).toBe(id));

  it('未知の地域はエラー', () => expect(() => calendarIdFromName('東京-1')).toThrow());
  it('地域名を取り出す', () => expect(parseCalendarName('栃尾地域-3')).toEqual({ region: '栃尾', number: 3 }));
});

describe('カレンダー CSV', () => {
  const { meta, file } = parseCalendarCsv(fixture('19-01u.csv').toString('utf8'));

  it('メタ情報', () => {
    expect(meta).toEqual({ id: 'nagaoka-1', name: '長岡地域-1', region: '長岡' });
    expect(file.fiscalYear).toBe(2026);
  });
  it('収集日を品目キーに変換する', () => {
    expect(file.days['2026-04-01']).toEqual(['moyasu']);
    expect(file.days['2026-04-02']).toEqual(['funen', 'bin']);
    expect(file.days['2026-04-30']).toBeUndefined();
  });
  it('番号なし地区', () => {
    expect(parseCalendarCsv(fixture('19-15u.csv').toString('utf8')).meta.id).toBe('mishima');
  });
  it('未知の品目列はエラー', () => {
    const csv = '地区,年月日,月,第n週,曜日,謎ごみ\n長岡地域-1,2026/4/1,4,1,水,○\n';
    expect(() => parseCalendarCsv(csv)).toThrow(/未知の品目列/);
  });
  it('年度判定', () => {
    expect(fiscalYearOf('2027-03-31')).toBe(2026);
    expect(fiscalYearOf('2027-04-01')).toBe(2027);
  });
});

describe('いつもなら収集日なのに休みの日', () => {
  const { file, unresolvedSkips } = parseCalendarCsv(fixture('19-01u.csv').toString('utf8'));

  it('第5週のびん缶', () => {
    expect(file.skipped?.['2026-07-30']).toEqual([{ k: 'bin', reason: 'fifth' }]);
  });
  it('年末年始（第5週と重なる日も年末年始とする）', () => {
    expect(file.skipped?.['2026-12-31']).toEqual([{ k: 'bin', reason: 'newYear' }]);
    expect(file.skipped?.['2027-01-01']).toEqual([{ k: 'namagomi', reason: 'newYear' }]);
  });
  it('休止期間は最初の週だけ載せる', () => {
    expect(file.skipped?.['2027-01-05']).toEqual([{ k: 'edaha', reason: 'season', until: '2027-02' }]);
    expect(file.skipped?.['2027-01-12']).toBeUndefined();
    expect(file.skipped?.['2027-01-14']).toEqual([{ k: 'furugi', reason: 'season', until: '2027-03' }]);
  });
  it('祝日はふだんどおり収集するので載せない', () => {
    expect(file.skipped?.['2026-04-29']).toBeUndefined();
    expect(Object.keys(file.skipped ?? {})).toHaveLength(7);
  });
  it('すべての品目でルールを割り出せる', () => expect(unresolvedSkips).toEqual([]));

  // 2026-04-01（水）から 1 年分
  const dates = Array.from({ length: 365 }, (_, i) => addDays('2026-04-01', i));
  it('理由に当たらない単発の休みは理由なし', () => {
    const days = Object.fromEntries(dates.filter((d) => d.endsWith('-01') || d.endsWith('-15')).map((d) => [d, ['moyasu' as const]]));
    // 毎週水曜の燃やすごみ。5/13（第2水）だけ休み
    const wed = Object.fromEntries(dates.filter((d, i) => i % 7 === 0 && d !== '2026-05-13').map((d) => [d, ['moyasu' as const]]));
    expect(detectSkips(dates, wed).skipped).toEqual({ '2026-05-13': [{ k: 'moyasu' }] });
    // 毎月 1 日・15 日のような曜日によらない収集はルールにできない
    expect(detectSkips(dates, days)).toEqual({ skipped: {}, unresolved: ['moyasu'] });
  });
});

describe('町内会対応表（CP932）', () => {
  const ids = new Set(
    ['nagaoka', 'nakanoshima', 'koshiji', 'washima', 'teradomari', 'tochio', 'kawaguchi'].flatMap((r) =>
      [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `${r}-${n}`),
    ).concat(['mishima', 'yamakoshi', 'oguni', 'yoita']),
  );
  const towns = parseTownsCsv(fixture('19-00.csv'), ids);

  it('全角数字の地区名を正規化して対応付ける', () => {
    expect(towns.find((t) => t.town === '青木町')).toEqual({ region: '長岡', town: '青木町', calendarIds: ['nagaoka-5'] });
  });
  it('地域をまたぐ割り当て（越路の町内会が長岡-５）', () => {
    expect(towns.some((t) => t.region === '越路' && t.calendarIds.includes('nagaoka-5'))).toBe(true);
  });
  it('存在しない地区を参照したらエラー', () => {
    expect(() => parseTownsCsv(fixture('19-00.csv'), new Set(['nagaoka-1']))).toThrow();
  });
});

describe('公開ページのリンク抽出', () => {
  const html = `
    <a href="./file/19-00.csv">一覧</a>
    <a href="./file/19-01u.csv">長岡地域-1</a><a href="./file/19-01s.csv">長岡地域-1</a>
    <a href="./file/19-10u.csv">中之島地域-1</a>`;
  it('UTF-8 版と対応表だけを絶対 URL で返す', () => {
    expect(extractCsvLinks(html)).toEqual({
      townsCsvUrl: 'https://www.city.nagaoka.niigata.jp/shisei/cate10/kankyo/file/19-00.csv',
      calendarCsvUrls: [
        'https://www.city.nagaoka.niigata.jp/shisei/cate10/kankyo/file/19-01u.csv',
        'https://www.city.nagaoka.niigata.jp/shisei/cate10/kankyo/file/19-10u.csv',
      ],
    });
  });
  it('リンクが無ければエラー', () => expect(() => extractCsvLinks('<p>no</p>')).toThrow());
});

describe('iCal 生成', () => {
  const ics = buildIcs(
    [{ id: 'nagaoka-1', name: '長岡地域-1', fiscalYear: 2026, days: { '2026-04-02': ['funen', 'bin'] } }],
    '20261207T000000Z',
  );
  it('終日イベントと安定した UID', () => {
    expect(ics).toContain('UID:nagaoka-1-20260402@nagaoka-gomi-cal');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260402');
    expect(ics).toContain('DTEND;VALUE=DATE:20260403');
    expect(ics).toContain('SUMMARY:不燃・びん缶');
  });
  it('英語版', () => {
    const en = buildIcs(
      [{ id: 'nagaoka-1', name: '長岡地域-1', fiscalYear: 2026, days: { '2026-04-02': ['funen', 'bin'] } }],
      '20261207T000000Z',
      'en',
    );
    expect(en).toContain('X-WR-CALNAME:Garbage collection Nagaoka-1');
    expect(en).toContain('SUMMARY:Non-burn / Cans');
    expect(en).toContain('UID:nagaoka-1-20260402@nagaoka-gomi-cal-en');
  });
  it('CRLF 改行・75 オクテット以内', () => {
    const lines = ics.split('\r\n');
    expect(lines.every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
});
