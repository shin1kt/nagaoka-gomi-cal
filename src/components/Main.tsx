import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CATEGORIES } from '../shared/categories.ts';
import {
  addDays,
  fiscalYearOf,
  formatShort,
  monthGrid,
  shiftMonth,
  toIsoDate,
  ymIndex,
  WEEKDAYS,
  type YearMonth,
} from '../shared/date.ts';
import type { DataIndex } from '../shared/types.ts';
import { loadAreas, loadCalendarDays, type Days } from '../lib/data.ts';
import type { Settings } from '../lib/storage.ts';
import { Chip } from './Chip.tsx';
import { CalendarIcon, GearIcon, PlusIcon } from './icons.tsx';

const WAIT_MESSAGE = '新年度のデータが公開されるまでお待ちください。';

/** 日付が変わったら再描画する（開きっぱなし対策） */
function useToday(): string {
  const [today, setToday] = useState(() => toIsoDate(new Date()));
  useEffect(() => {
    const check = () => setToday(toIsoDate(new Date()));
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}

interface Props {
  index: DataIndex;
  settings: Settings;
  onSelect: (i: number) => void;
  onSetup: () => void;
  onExport: () => void;
}

export function Main({ index, settings, onSelect, onSetup, onExport }: Props) {
  const today = useToday();
  const { selections, activeIndex } = settings;
  const active = selections[activeIndex] ?? selections[0];
  const [daysById, setDaysById] = useState<Record<string, Days>>({});
  const [loadError, setLoadError] = useState(false);
  const covered = (iso: string) => index.fiscalYears.includes(fiscalYearOf(iso));

  useEffect(() => {
    if (daysById[active.calendarId]) return;
    setLoadError(false);
    loadCalendarDays(active.calendarId, index.fiscalYears).then(
      (d) => setDaysById((m) => ({ ...m, [active.calendarId]: d })),
      () => setLoadError(true),
    );
  }, [active.calendarId]);

  const days = daysById[active.calendarId];
  const [calendarNames, setCalendarNames] = useState<Record<string, string>>({});
  useEffect(() => {
    loadAreas(index.fiscalYears[0]).then(
      (a) => setCalendarNames(Object.fromEntries(a.calendars.map((c) => [c.id, c.name]))),
      () => {},
    );
  }, []);

  // アクティブなタブを見える位置に
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeIndex]);

  return (
    <>
      <header class="header">
        <h1>長岡市ごみカレンダー</h1>
        <button type="button" class="icon-btn" aria-label="地域の設定" onClick={onSetup}>
          <GearIcon />
        </button>
      </header>

      <div class="tabs" role="tablist" aria-label="地域" ref={tabsRef}>
        {selections.map((s, i) => (
          <button
            type="button"
            role="tab"
            key={`${s.calendarId}-${s.town}`}
            class="tab"
            aria-selected={i === activeIndex}
            onClick={() => onSelect(i)}
          >
            <span class="tab-town">{s.town}</span>
            <span class="tab-area">{calendarNames[s.calendarId] ?? ''}</span>
          </button>
        ))}
        <a href="#/setup" class="tab-add" aria-label="地域を追加">
          <PlusIcon />
        </a>
      </div>

      <div role="tabpanel" aria-label={`${active.town}の収集日`}>
        {loadError ? (
          <p class="message" style={{ margin: '0 16px' }}>
            データを読み込めませんでした。通信状況を確認して再読み込みしてください。
          </p>
        ) : (
          <>
            <TodayCard date={today} days={days} covered={covered(today)} />
            <section class="next" aria-label="明日と明後日">
              <DayCard label="明日" date={addDays(today, 1)} days={days} covered={covered(addDays(today, 1))} />
              <DayCard label="明後日" date={addDays(today, 2)} days={days} covered={covered(addDays(today, 2))} />
            </section>
            <MonthCalendar key={active.calendarId} today={today} days={days} index={index} covered={covered} />
          </>
        )}
      </div>

      <ul class="legend" aria-label="凡例">
        {CATEGORIES.map((c) => (
          <li key={c.key}>
            <Chip k={c.key} size="small" />
            <span>{c.label}</span>
          </li>
        ))}
      </ul>

      <div style={{ padding: '18px 16px 0' }}>
        <button type="button" class="btn btn-plain" style={{ width: '100%' }} onClick={onExport}>
          <CalendarIcon />
          カレンダーアプリに登録
        </button>
      </div>

      <footer class="footer">
        出典：
        <a href={index.source.pageUrl} target="_blank" rel="noopener">
          {index.source.attribution}
        </a>
        （{index.source.license}）を加工して作成。
        <br />
        データ更新日 {index.updatedAt.replace(/-/g, '/')}・正確な情報は市の公式情報をご確認ください。
      </footer>
    </>
  );
}

function TodayCard({ date, days, covered }: { date: string; days?: Days; covered: boolean }) {
  const items = days?.[date] ?? [];
  return (
    <section class="today" aria-label="今日">
      <h2 class="day-head">
        <span class="label">今日</span>
        <span class="date">{formatShort(date)}</span>
      </h2>
      {!days ? (
        <p class="none">読み込み中…</p>
      ) : !covered ? (
        <div>
          <p class="none-big">データなし</p>
          <p class="note" style={{ marginTop: 4 }}>{WAIT_MESSAGE}</p>
        </div>
      ) : items.length === 0 ? (
        <p class="none-big">収集はありません</p>
      ) : (
        <>
          <div class="chips">
            {items.map((k) => (
              <Chip key={k} k={k} size="huge" />
            ))}
          </div>
          <p class="note" style={{ fontSize: 12, color: 'var(--ink-2)' }}>
            {items.map((k) => CATEGORIES.find((c) => c.key === k)!.label).join('、')}
          </p>
        </>
      )}
    </section>
  );
}

function DayCard({ label, date, days, covered }: { label: string; date: string; days?: Days; covered: boolean }) {
  const items = days?.[date] ?? [];
  return (
    <section class="card" aria-label={label}>
      <h2 class="day-head" style={{ gap: 6 }}>
        <span class="label">{label}</span>
        <span class="date">{formatShort(date)}</span>
      </h2>
      {!days ? null : !covered ? (
        <p class="none">データなし</p>
      ) : items.length === 0 ? (
        <p class="none">収集なし</p>
      ) : (
        <div class="chips">
          {items.map((k) => (
            <Chip key={k} k={k} />
          ))}
        </div>
      )}
    </section>
  );
}

function MonthCalendar({
  today,
  days,
  index,
  covered,
}: {
  today: string;
  days?: Days;
  index: DataIndex;
  covered: (iso: string) => boolean;
}) {
  const [y, m] = today.split('-').map(Number);
  const current: YearMonth = { year: y, month: m };
  const [ym, setYm] = useState<YearMonth>(current);

  // 表示できる範囲：最古の年度の4月 〜 最新年度の翌月（「お待ちください」表示用）まで。今月は常に含める
  const [lo, hi] = useMemo(() => {
    const min = { year: Math.min(...index.fiscalYears), month: 4 };
    const max = shiftMonth({ year: Math.max(...index.fiscalYears) + 1, month: 3 }, 1);
    return [Math.min(ymIndex(min), ymIndex(current)), Math.max(ymIndex(max), ymIndex(current))];
  }, [index, today]);

  const weeks = monthGrid(ym);
  const monthCovered = weeks.flat().some((d) => d && covered(d));
  const afterData = ymIndex(ym) > ymIndex({ year: Math.max(...index.fiscalYears) + 1, month: 3 });

  return (
    <section class="card calendar" aria-label="月カレンダー">
      <div class="cal-head">
        <button type="button" class="icon-btn" aria-label="前の月" disabled={ymIndex(ym) <= lo} onClick={() => setYm(shiftMonth(ym, -1))}>
          ‹
        </button>
        <h2 aria-live="polite">
          {ym.year}年{ym.month}月
        </h2>
        <button type="button" class="icon-btn" aria-label="次の月" disabled={ymIndex(ym) >= hi} onClick={() => setYm(shiftMonth(ym, 1))}>
          ›
        </button>
      </div>
      {!monthCovered ? (
        <p class="cal-empty">
          この月のデータはありません。
          {afterData && (
            <>
              <br />
              {WAIT_MESSAGE}
            </>
          )}
        </p>
      ) : (
        <table class="cal-grid">
          <thead>
            <tr>
              {WEEKDAYS.map((w, i) => (
                <th key={w} scope="col" class={i === 0 ? 'sun' : i === 6 ? 'sat' : undefined}>
                  {w}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, wi) => (
              <tr key={wi}>
                {week.map((d, i) =>
                  d ? (
                    <td key={d} class={d === today ? 'is-today' : undefined} aria-current={d === today ? 'date' : undefined}>
                      <span class={`cal-num ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}`}>{Number(d.slice(8))}</span>
                      {(days?.[d] ?? []).map((k) => (
                        <Chip key={k} k={k} size="small" />
                      ))}
                    </td>
                  ) : (
                    <td key={`e${i}`} />
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
