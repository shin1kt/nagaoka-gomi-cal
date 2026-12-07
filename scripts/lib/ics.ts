import { calendarNameEn } from '../../src/shared/areaId.ts';
import { CATEGORY_BY_KEY } from '../../src/shared/categories.ts';
import type { CalendarFile } from '../../src/shared/types.ts';

/** RFC 5545 のテキストエスケープ */
function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/** 75 オクテットで行を折り返す（RFC 5545 3.1） */
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  for (const ch of line) {
    const limit = out.length === 0 ? 75 : 74; // 継続行は先頭スペース分を引く
    if (enc.encode(cur + ch).length > limit) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
}

function nextDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

const compact = (iso: string) => iso.replace(/-/g, '');

/**
 * 地区ごとの購読用 iCal を生成する（複数年度をまとめて渡せる）。
 * 1 日 1 イベント（品目は短縮名で SUMMARY に並べる）。UID は日付と地区で安定させ、
 * 再生成しても購読側で重複しないようにする。
 */
export function buildIcs(calendars: CalendarFile[], dtstamp: string, lang: 'ja' | 'en' = 'ja'): string {
  const en = lang === 'en';
  const name = en ? calendarNameEn(calendars[0].id) : calendars[0].name;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nagaoka-gomi-cal//JA',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(en ? `Garbage collection ${name}` : `ごみ収集 ${name}`)}`,
    `X-WR-CALDESC:${esc(
      en
        ? 'Source: Nagaoka City “Garbage Collection Calendar by Area” (CC BY), modified.'
        : '出典：長岡市「地域別ごみ収集カレンダー」（CC BY）',
    )}`,
    'X-WR-TIMEZONE:Asia/Tokyo',
    'REFRESH-INTERVAL;VALUE=DURATION:P1D',
    'X-PUBLISHED-TTL:P1D',
  ];
  for (const cal of calendars) {
    for (const [date, keys] of Object.entries(cal.days).sort(([a], [b]) => a.localeCompare(b))) {
      const cats = keys.map((k) => CATEGORY_BY_KEY[k]);
      lines.push(
        'BEGIN:VEVENT',
        `UID:${cal.id}-${compact(date)}@nagaoka-gomi-cal${en ? '-en' : ''}`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART;VALUE=DATE:${compact(date)}`,
        `DTEND;VALUE=DATE:${compact(nextDay(date))}`,
        `SUMMARY:${esc(cats.map((c) => (en ? c.en.short : c.short)).join(en ? ' / ' : '・'))}`,
        `DESCRIPTION:${esc(cats.map((c) => (en ? c.en.label : c.label)).join('\n'))}`,
        'END:VEVENT',
      );
    }
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
