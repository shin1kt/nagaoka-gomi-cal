import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addDays, fiscalYearOf, formatShort, monthGrid, shiftMonth } from '../src/shared/date.ts';
import { baseName, normalizeName, searchTowns } from '../src/lib/search.ts';
import { loadSettings, saveSettings } from '../src/lib/storage.ts';
import { groupSkips } from '../src/lib/skipNotes.ts';
import type { AreasFile } from '../src/shared/types.ts';

const areas: AreasFile = JSON.parse(readFileSync(new URL('../public/data/2026/areas.json', import.meta.url), 'utf8'));

describe('日付', () => {
  it('月またぎ・年またぎ', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('年度', () => expect(fiscalYearOf('2027-03-31')).toBe(2026));
  it('表示形式', () => expect(formatShort('2026-12-07')).toBe('12/7（月）'));
  it('月送り', () => expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 }));
  it('日曜始まりのグリッド（2026年12月は火曜始まり・5週）', () => {
    const g = monthGrid({ year: 2026, month: 12 });
    expect(g).toHaveLength(5);
    expect(g[0].slice(0, 3)).toEqual([null, null, '2026-12-01']);
  });
});

describe('町名の正規化と検索', () => {
  it('全角数字・範囲・漢数字の丁目', () => {
    expect(normalizeName('青葉台１～５')).toBe('青葉台1~5');
    expect(normalizeName('大手通二丁目')).toBe('大手通2');
    expect(baseName('青葉台１～５')).toBe('青葉台');
    expect(baseName('曙１丁目マンションみつば')).toBe('曙');
  });
  it('部分一致で探せる', () => {
    const r = searchTowns(areas.towns, '青木');
    expect(r[0].town).toBe('青木町');
  });
  it('住所をそのまま入れても（丁目付き）ヒットする', () => {
    const r = searchTowns(areas.towns, '青葉台二丁目');
    expect(r.map((t) => t.town)).toContain('青葉台１～５');
  });
  it('地域名だけでは大量ヒットしない（上限）', () => {
    expect(searchTowns(areas.towns, '長岡', 60).length).toBeLessThanOrEqual(60);
  });
  it('空なら空', () => expect(searchTowns(areas.towns, '  ')).toEqual([]));
});

describe('設定の保存', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as Storage;
  };
  it('保存して読み戻せる', () => {
    const s = mem();
    const v = { selections: [{ calendarId: 'nagaoka-5', town: '青木町', region: '長岡' }], activeIndex: 0 };
    saveSettings(v, s);
    expect(loadSettings(s)).toEqual(v);
  });
  it('壊れた値は初期値に戻す', () => {
    const s = mem();
    s.setItem('nagaoka-gomi-cal:v1', '{broken');
    expect(loadSettings(s)).toEqual({ selections: [], activeIndex: 0 });
  });
  it('範囲外の activeIndex を丸める', () => {
    const s = mem();
    s.setItem('nagaoka-gomi-cal:v1', JSON.stringify({ selections: [{ calendarId: 'a', town: 'b', region: 'c' }], activeIndex: 5 }));
    expect(loadSettings(s).activeIndex).toBe(0);
  });
});

describe('多言語', async () => {
  const { detectLang, MESSAGES } = await import('../src/i18n.ts');
  const store = (v: string | null) => ({ getItem: () => v });
  it('保存済みの選択を優先', () => expect(detectLang(store('en'), ['ja-JP'])).toBe('en'));
  it('ブラウザが英語なら英語', () => expect(detectLang(store(null), ['en-US', 'ja'])).toBe('en'));
  it('ブラウザが日本語なら日本語', () => expect(detectLang(store(null), ['ja-JP', 'en'])).toBe('ja'));
  it('対応外の言語だけなら日本語', () => expect(detectLang(store(null), ['fr-FR', 'de'])).toBe('ja'));
  it('言語情報がなければ日本語', () => expect(detectLang(null, [])).toBe('ja'));
  it('英語の日付・月', () => {
    expect(MESSAGES.en.formatDate('2026-12-07')).toBe('Mon, Dec 7');
    expect(MESSAGES.en.monthTitle(2026, 12)).toBe('December 2026');
    expect(MESSAGES.en.shortCalendarName('nagaoka-5')).toBe('Nagaoka-5');
    expect(MESSAGES.en.regionName('寺泊')).toBe('Teradomari');
  });
  it('英語の短縮名はセルに収まる長さ', async () => {
    const { CATEGORIES } = await import('../src/shared/categories.ts');
    for (const c of CATEGORIES) expect(c.en.short.length).toBeLessThanOrEqual(8);
  });
});

describe('ホーム画面に追加', async () => {
  const { isIos } = await import('../src/lib/install.ts');
  it('iPhone / iPad（iPadOS は Mac を名乗る）を判定', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
    expect(isIos('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 5)).toBe(false);
  });
});

describe('読みでの検索（実データ）', () => {
  const names = (q: string) => searchTowns(areas.towns, q).map((t) => t.town);
  it('j で城内町が出る', () => expect(names('j')).toContain('城内町１'));
  it('じょ・jo・jou でも出る', () => {
    for (const q of ['じょ', 'jo', 'jou', 'ジョウナイ', 'jonai']) expect(names(q)).toContain('城内町１');
  });
  it('合併地域の町名（寺泊の岩方）', () => expect(names('iwakata').length).toBeGreaterThan(0));
  it('漢字の入力では読み検索しない', () => expect(names('城内')).toEqual(['城内町１', '城内町２・３']));
  it('読みの先頭が違うものは出ない', () => expect(names('jonai')).not.toContain('青木町'));
});

describe('休みの注意書き', () => {
  it('理由と休止の終わりが同じ品目をまとめる', () => {
    expect(
      groupSkips([
        { k: 'bin', reason: 'newYear' },
        { k: 'funen', reason: 'newYear' },
        { k: 'edaha', reason: 'season', until: '2027-02' },
        { k: 'moyasu' },
      ]),
    ).toEqual([
      { keys: ['bin', 'funen'], reason: 'newYear', untilMonth: undefined },
      { keys: ['edaha'], reason: 'winter', untilMonth: 2 },
      { keys: ['moyasu'], reason: undefined, untilMonth: undefined },
    ]);
  });
  it('冬以外に終わる休止は「休止期間」', () => {
    expect(groupSkips([{ k: 'edaha', reason: 'season', until: '2026-08' }])[0].reason).toBe('season');
  });
  it('データが無ければ何も出さない', () => expect(groupSkips(undefined)).toEqual([]));
});
