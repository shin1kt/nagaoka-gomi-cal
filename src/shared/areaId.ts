/** 地域名 → 地区 ID のスラッグ。市が地域を追加した場合はここに追記する */
export const REGION_SLUGS: Record<string, string> = {
  長岡: 'nagaoka',
  中之島: 'nakanoshima',
  越路: 'koshiji',
  三島: 'mishima',
  山古志: 'yamakoshi',
  小国: 'oguni',
  和島: 'washima',
  寺泊: 'teradomari',
  栃尾: 'tochio',
  与板: 'yoita',
  川口: 'kawaguchi',
};

/** 全角英数字・全角ハイフン類を半角にする */
export function toHalfWidth(s: string): string {
  return s
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[－−‐ー―]/g, (c, i, str) => {
      // 長音「ー」はカナの後ろなら残す
      if (c === 'ー' && /[ァ-ヶｦ-ﾟ]/.test(str[i - 1] ?? '')) return c;
      return '-';
    });
}

/**
 * 地区名を解析する。
 * カレンダー CSV の「長岡地域-1」「三島地域」、対応表の「長岡-５」「三島」のどちらにも対応。
 */
export function parseCalendarName(raw: string): { region: string; number: number | null } {
  const s = toHalfWidth(raw.trim());
  const m = s.match(/^(.+?)(?:地域)?(?:-(\d+))?$/);
  if (!m) throw new Error(`地区名を解析できません: ${raw}`);
  return { region: m[1], number: m[2] ? Number(m[2]) : null };
}

export function calendarIdFromName(raw: string): string {
  const { region, number } = parseCalendarName(raw);
  const slug = REGION_SLUGS[region];
  if (!slug) throw new Error(`未知の地域です（REGION_SLUGS に追加してください）: ${raw}`);
  return number === null ? slug : `${slug}-${number}`;
}

/** 地区 ID → 英語表示名（例: nagaoka-5 → Nagaoka-5, mishima → Mishima） */
export function calendarNameEn(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}

/** 地域名 → 英語表示名（例: 長岡 → Nagaoka）。未知ならそのまま */
export function regionNameEn(region: string): string {
  const slug = REGION_SLUGS[region];
  return slug ? calendarNameEn(slug) : region;
}
