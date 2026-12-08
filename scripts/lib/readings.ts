import { createRequire } from 'node:module';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import type { Tokenizer, IpadicFeatures } from 'kuromoji';
import kuromoji from 'kuromoji';
import { baseName, normalizeName } from '../../src/lib/search.ts';
import { toHiragana } from '../../src/lib/romaji.ts';
import type { TownEntry } from '../../src/shared/types.ts';

/** 地域名（合併前の旧市町村名）の読み。町字マスターでは「寺泊岩方」「与板町岩方」のように前に付く */
const REGION_KANA: Record<string, string> = {
  長岡: 'ナガオカ',
  中之島: 'ナカノシマ',
  越路: 'コシジ',
  三島: 'ミシマ',
  山古志: 'ヤマコシ',
  小国: 'オグニ',
  和島: 'ワシマ',
  寺泊: 'テラドマリ',
  栃尾: 'トチオ',
  与板: 'ヨイタ',
  川口: 'カワグチ',
};

export interface AbrIndex {
  /** 大字・町名 → カナ */
  towns: Map<string, string>;
  /** 小字名 → カナ */
  koaza: Map<string, string>;
  /** 長い順（前方一致用） */
  townNamesByLength: string[];
}

/** デジタル庁 アドレス・ベース・レジストリ 町字マスター（code4fukui 版 CSV）を索引にする */
export function indexAbr(csv: string): AbrIndex {
  const rows: Record<string, string>[] = parse(csv.replace(/^﻿/, ''), { columns: true, skip_empty_lines: true });
  const towns = new Map<string, string>();
  const koaza = new Map<string, string>();
  for (const r of rows) {
    if (r['大字・町名'] && r['大字・町名_カナ']) towns.set(normalizeName(r['大字・町名']), r['大字・町名_カナ']);
    if (r['小字名'] && r['小字名_カナ']) koaza.set(normalizeName(r['小字名']), r['小字名_カナ']);
  }
  if (towns.size === 0) throw new Error('町字マスターの列が想定と異なります（大字・町名 / 大字・町名_カナ）');
  return { towns, koaza, townNamesByLength: [...towns.keys()].sort((a, b) => b.length - a.length) };
}

/** 町字マスターから読みを引く。見つからなければ null */
export function abrReading(town: TownEntry, abr: AbrIndex): string | null {
  const name = normalizeName(town.town);
  const base = baseName(town.town);
  const direct = abr.towns.get(base) ?? abr.towns.get(name) ?? abr.koaza.get(base) ?? abr.koaza.get(name);
  if (direct) return direct;

  // 合併地域：「寺泊」「与板町」などを前に付けた名前で引き、その読みを外す
  const rk = REGION_KANA[town.region];
  if (rk) {
    for (const [prefix, prefixKana] of [
      [town.region, rk],
      [`${town.region}町`, `${rk}マチ`],
    ]) {
      const kana = abr.towns.get(normalizeName(prefix + base));
      if (kana?.startsWith(prefixKana) && kana.length > prefixKana.length) return kana.slice(prefixKana.length);
    }
  }

  // 「上除町北原」のように町名で始まる名前は、その町名の読み（前方一致の検索にはこれで足りる）
  const head = abr.townNamesByLength.find((n) => n.length >= 2 && name.startsWith(n));
  if (head) return abr.towns.get(head)!;

  // 「サーパス古正寺」のようにカナで始まる名前は、そのカナ部分
  const kana = name.match(/^[ァ-ヶー]{2,}|^[ぁ-ゖー]{2,}/)?.[0];
  return kana ?? null;
}

export function loadTokenizer(): Promise<Tokenizer<IpadicFeatures>> {
  const require = createRequire(import.meta.url);
  const dicPath = path.join(path.dirname(require.resolve('kuromoji/package.json')), 'dict');
  return new Promise((resolve, reject) =>
    kuromoji.builder({ dicPath }).build((err, t) => (err ? reject(err) : resolve(t))),
  );
}

/**
 * 形態素解析の辞書による読み（町字マスターに無い名前の補完用。誤読もありうる）。
 * 辞書に無い語が出たら、そこまでの読みだけを返す。
 */
export function dictionaryReading(town: string, tokenizer: Tokenizer<IpadicFeatures>): string | null {
  // 括弧書き（補足）は除く。「〜丁」は町名ではチョウと読む
  const text = normalizeName(town).replace(/[(（].*$/, '').replace(/[0-9~・、,.\s].*$/, '');
  const m = text.match(/^(.*)丁$/);
  const target = m ? m[1] : text;
  let out = '';
  for (const tk of tokenizer.tokenize(target)) {
    const r = tk.reading && tk.reading !== '*' ? tk.reading : /^[ァ-ヶぁ-ゖー]+$/.test(tk.surface_form) ? tk.surface_form : null;
    if (!r) break;
    out += r;
  }
  if (m && out) out += 'チョウ';
  return out.length >= 2 ? out : null;
}

/** 町内会に読み（ひらがな）を付ける。町字マスターを優先し、無いものは辞書で補う */
export function attachReadings(
  towns: TownEntry[],
  abr: AbrIndex,
  tokenizer: Tokenizer<IpadicFeatures>,
): { towns: TownEntry[]; fromAbr: number; fromDictionary: number; none: number } {
  let fromAbr = 0;
  let fromDictionary = 0;
  let none = 0;
  const result = towns.map((t) => {
    const a = abrReading(t, abr);
    if (a) {
      fromAbr++;
      return { ...t, kana: toHiragana(a) };
    }
    const d = dictionaryReading(t.town, tokenizer);
    if (d) {
      fromDictionary++;
      return { ...t, kana: toHiragana(d) };
    }
    none++;
    return t;
  });
  return { towns: result, fromAbr, fromDictionary, none };
}
