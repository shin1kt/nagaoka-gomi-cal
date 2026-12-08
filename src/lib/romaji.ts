/**
 * かな・ローマ字の「ゆるい比較キー」。
 * 読み（ひらがな）と入力（ローマ字・かな混在可）を同じ形に変換し、前方一致で比較する。
 * ヘボン式・訓令式・ワープロ入力の違い（si/shi, tu/tsu, ou/o など）を吸収する。
 */

const BASE: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ゔ: 'vu', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
};
const YOON: Record<string, string> = { ゃ: 'a', ゅ: 'u', ょ: 'o' };

export function toHiragana(s: string): string {
  return s.normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

/** ひらがな → ヘボン式寄りのローマ字（かな以外はそのまま） */
export function kanaToRomaji(input: string): string {
  const s = toHiragana(input);
  let out = '';
  let sokuon = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === 'っ') {
      sokuon = true;
      continue;
    }
    if (c === 'ー') continue; // 長音は無視（比較キーでも長音を畳むため）
    let r = BASE[c];
    if (r === undefined) {
      out += c;
      sokuon = false;
      continue;
    }
    const next = s[i + 1];
    if (next && YOON[next]) {
      // きゃ → kya、しゃ → sha、ちゃ → cha、じゃ → ja
      r = r === 'shi' || r === 'chi' || r === 'ji' ? r.slice(0, -1) + YOON[next] : r.slice(0, -1) + 'y' + YOON[next];
      i++;
    }
    if (sokuon) {
      out += r.startsWith('ch') ? 't' : r[0];
      sokuon = false;
    }
    out += r;
  }
  return out;
}

/** 比較用キー。入力がローマ字でも、かなでも、混在でもよい */
export function looseKey(input: string): string {
  return kanaToRomaji(input)
    .toLowerCase()
    .replace(/[āâ]/g, 'a')
    .replace(/[īî]/g, 'i')
    .replace(/[ūû]/g, 'u')
    .replace(/[ēê]/g, 'e')
    .replace(/[ōô]/g, 'o')
    .replace(/[^a-z']/g, '')
    .replace(/n'/g, 'n')
    .replace(/nn/g, 'n')
    .replace(/m(?=[bmp])/g, 'n')
    .replace(/(?:sy|sh)(?=[aueo])/g, 'sh')
    .replace(/(?:ty|cy|ch)(?=[aueo])/g, 'ch')
    .replace(/(?:zy|jy|j)(?=[aueo])/g, 'j')
    .replace(/si/g, 'shi')
    .replace(/ti/g, 'chi')
    .replace(/tu/g, 'tsu')
    .replace(/(?<![sc])hu/g, 'fu')
    .replace(/[zd]i/g, 'ji')
    .replace(/du/g, 'zu')
    .replace(/tch/g, 'cch')
    .replace(/o[ou]/g, 'o')
    .replace(/uu/g, 'u')
    .replace(/'/g, '');
}

/** 漢字を含まない（読みでの検索とみなせる）入力か */
export function isPhoneticQuery(q: string): boolean {
  return /^[\sa-zA-Zａ-ｚＡ-Ｚぁ-ゖァ-ヶー'’āīūēōâîûêô]+$/.test(q.trim()) && q.trim().length > 0;
}
