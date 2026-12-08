import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { abrReading, dictionaryReading, indexAbr, loadTokenizer } from '../scripts/lib/readings.ts';

const abr = indexAbr(readFileSync(new URL('../data-src/abr-town-152021.csv', import.meta.url), 'utf8'));
const town = (region: string, name: string) => ({ region, town: name, calendarIds: [] });

describe('町字マスターからの読み', () => {
  it('町名の読み', () => expect(abrReading(town('長岡', '城内町２・３'), abr)).toBe('ジョウナイチョウ'));
  it('合併地域は地域名の読みを外す（寺泊岩方 → イワカタ）', () =>
    expect(abrReading(town('寺泊', '岩方'), abr)).toBe('イワカタ'));
  it('町名で始まる名前は町名の読み', () => expect(abrReading(town('長岡', '上除町北原'), abr)).toBe('カミノゾキマチ'));
  it('カナで始まる名前はそのカナ', () => expect(abrReading(town('長岡', 'サーパス古正寺'), abr)).toBe('サーパス'));
});

describe('辞書による補完', () => {
  let tokenizer: Awaited<ReturnType<typeof loadTokenizer>>;
  beforeAll(async () => {
    tokenizer = await loadTokenizer();
  }, 30_000);
  it('一般的な読み', () => expect(dictionaryReading('港町', tokenizer)).toBe('ミナトチョウ'));
  it('「〜丁」はチョウ', () => expect(dictionaryReading('下丁', tokenizer)?.endsWith('チョウ')).toBe(true));
  it('括弧書きは除く', () => expect(dictionaryReading('長岡保養園（補足）', tokenizer)).toBe('ナガオカホヨウエン'));
});
