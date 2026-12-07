import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addDays, fiscalYearOf, formatShort, monthGrid, shiftMonth } from '../src/shared/date.ts';
import { asPostalCode, baseName, normalizeName, searchTowns } from '../src/lib/search.ts';
import { loadSettings, saveSettings } from '../src/lib/storage.ts';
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
  it('郵便番号の判定', () => {
    expect(asPostalCode('940-0083')).toBe('9400083');
    expect(asPostalCode('〒９４０００８３')).toBe('9400083');
    expect(asPostalCode('青木町')).toBeNull();
    expect(asPostalCode('94000')).toBeNull();
  });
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
