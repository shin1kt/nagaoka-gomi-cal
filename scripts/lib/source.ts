export const SOURCE_PAGE_URL = 'https://www.city.nagaoka.niigata.jp/shisei/cate10/kankyo/19.html';

export interface SourceLinks {
  /** 町内会対応表（CP932） */
  townsCsvUrl: string;
  /** 地区別カレンダー CSV（UTF-8 版） */
  calendarCsvUrls: string[];
}

/**
 * 公開ページの HTML から CSV へのリンクを抽出する。
 * ファイル番号はハードコードせず、地区の追加・欠番に追従する。
 */
export function extractCsvLinks(html: string, pageUrl: string = SOURCE_PAGE_URL): SourceLinks {
  const hrefs = [...html.matchAll(/href="([^"]*\/19-(\d+)(u|s)?\.csv)"/g)];
  let townsCsvUrl: string | undefined;
  const calendarCsvUrls = new Set<string>();
  for (const [, href, num, enc] of hrefs) {
    const url = new URL(href, pageUrl).toString();
    if (num === '00' && !enc) townsCsvUrl = url;
    else if (num !== '00' && enc === 'u') calendarCsvUrls.add(url);
  }
  if (!townsCsvUrl) throw new Error('町内会対応表（19-00.csv）のリンクが見つかりません。ページ構成が変わった可能性があります');
  if (calendarCsvUrls.size === 0) throw new Error('カレンダー CSV のリンクが見つかりません。ページ構成が変わった可能性があります');
  return { townsCsvUrl, calendarCsvUrls: [...calendarCsvUrls].sort() };
}
