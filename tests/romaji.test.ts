import { describe, expect, it } from 'vitest';
import { isPhoneticQuery, kanaToRomaji, looseKey } from '../src/lib/romaji.ts';

describe('かな → ローマ字', () => {
  it.each([
    ['じょうないちょう', 'jounaichou'],
    ['ひゃく', 'hyaku'],
    ['しゃ', 'sha'],
    ['ちゃ', 'cha'],
    ['きっさ', 'kissa'],
    ['まっち', 'matchi'],
    ['テラドマリ', 'teradomari'],
    ['しんばし', 'shinbashi'],
  ])('%s → %s', (k, r) => expect(kanaToRomaji(k)).toBe(r));
});

describe('ゆるい比較キー（入力の揺れを吸収）', () => {
  const reading = looseKey('じょうないちょう');
  it.each(['j', 'jo', 'jou', 'jyo', 'zyo', 'jona', 'jōnai', 'じょ', 'ジョウ', 'じょうな'])('%s は城内町に前方一致', (q) =>
    expect(reading.startsWith(looseKey(q))).toBe(true),
  );
  it('訓令式・ワープロ式', () => {
    expect(looseKey('si')).toBe(looseKey('shi'));
    expect(looseKey('tuti')).toBe(looseKey('tsuchi'));
    expect(looseKey('hukusima')).toBe(looseKey('fukushima'));
    expect(looseKey('shu')).toBe('shu');
    expect(looseKey('shimbashi')).toBe(looseKey('しんばし'));
    expect(looseKey('konnya')).toBe(looseKey('こんや'));
  });
  it('違うものは一致しない', () => {
    expect(looseKey('あおき').startsWith(looseKey('j'))).toBe(false);
  });
  it('読み検索かどうか', () => {
    expect(isPhoneticQuery('jo')).toBe(true);
    expect(isPhoneticQuery('じょ')).toBe(true);
    expect(isPhoneticQuery('城内')).toBe(false);
    expect(isPhoneticQuery(' ')).toBe(false);
  });
});
