import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useI18n } from '../i18n.ts';
import { CATEGORIES } from '../shared/categories.ts';
import {
  addDays,
  fiscalYearOf,
  monthGrid,
  shiftMonth,
  toIsoDate,
  ymIndex,
  type YearMonth,
} from '../shared/date.ts';
import type { DataIndex } from '../shared/types.ts';
import { loadAreas, loadCalendarDays, type CalendarData, type Days } from '../lib/data.ts';
import { groupSkips } from '../lib/skipNotes.ts';
import type { SkipEntry } from '../shared/types.ts';
import type { Settings } from '../lib/storage.ts';
import { Chip } from './Chip.tsx';
import { AlertIcon, CalendarIcon, GearIcon, PlusIcon } from './icons.tsx';
import { LangSwitch } from './LangSwitch.tsx';
import { InstallButton } from './InstallButton.tsx';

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
  const { t } = useI18n();
  const today = useToday();
  const { selections, activeIndex } = settings;
  const active = selections[activeIndex] ?? selections[0];
  const [dataById, setDataById] = useState<Record<string, CalendarData>>({});
  const [loadError, setLoadError] = useState(false);
  const covered = (iso: string) => index.fiscalYears.includes(fiscalYearOf(iso));

  useEffect(() => {
    if (dataById[active.calendarId]) return;
    setLoadError(false);
    loadCalendarDays(active.calendarId, index.fiscalYears).then(
      (d) => setDataById((m) => ({ ...m, [active.calendarId]: d })),
      () => setLoadError(true),
    );
  }, [active.calendarId]);

  const days = dataById[active.calendarId]?.days;
  const skipped = dataById[active.calendarId]?.skipped;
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
        <h1>{t.appName}</h1>
        <div class="header-actions">
          <LangSwitch />
          <button type="button" class="icon-btn" aria-label={t.settings} onClick={onSetup}>
            <GearIcon />
          </button>
        </div>
      </header>

      <div class="tabs" role="tablist" aria-label={t.areasNav} ref={tabsRef}>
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
            <span class="tab-area">{t.calendarName(s.calendarId, calendarNames[s.calendarId])}</span>
          </button>
        ))}
        <a href="#/setup" class="tab-add" aria-label={t.addArea}>
          <PlusIcon />
        </a>
      </div>

      <div role="tabpanel" aria-label={t.collectionOf(active.town)}>
        {loadError ? (
          <p class="message" style={{ margin: '0 16px' }}>
            {t.loadError}
          </p>
        ) : (
          <>
            <TodayCard date={today} days={days} skips={skipped?.[today]} covered={covered(today)} />
            <section class="next" aria-label={t.nextDays}>
              <DayCard label={t.tomorrow} date={addDays(today, 1)} days={days} skips={skipped?.[addDays(today, 1)]} covered={covered(addDays(today, 1))} />
              <DayCard label={t.dayAfter} date={addDays(today, 2)} days={days} skips={skipped?.[addDays(today, 2)]} covered={covered(addDays(today, 2))} />
            </section>
            <MonthCalendar key={active.calendarId} today={today} days={days} index={index} covered={covered} />
          </>
        )}
      </div>

      <ul class="legend" aria-label={t.legend}>
        {CATEGORIES.map((c) => (
          <li key={c.key}>
            <Chip k={c.key} size="small" />
            <span>{t.categoryLabel(c.key)}</span>
          </li>
        ))}
      </ul>

      <div style={{ padding: '18px 16px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button type="button" class="btn btn-plain" style={{ width: '100%' }} onClick={onExport}>
          <CalendarIcon />
          {t.addToCalendar}
        </button>
        <InstallButton />
      </div>

      <footer class="footer">
        {t.source}
        <a href={index.source.pageUrl} target="_blank" rel="noopener">
          {t.attribution(index.source.attribution)}
        </a>
        {t.sourceSuffix(index.source.license)}
        <br />
        {t.updatedAt(index.updatedAt)}
      </footer>
    </>
  );
}

function TodayCard({ date, days, skips, covered }: { date: string; days?: Days; skips?: SkipEntry[]; covered: boolean }) {
  const { t } = useI18n();
  const items = days?.[date] ?? [];
  return (
    <section class="today" aria-label={t.today}>
      <h2 class="day-head">
        <span class="label">{t.today}</span>
        <span class="date">{t.formatDate(date)}</span>
      </h2>
      {!days ? (
        <p class="none">{t.loading}</p>
      ) : !covered ? (
        <div>
          <p class="none-big">{t.noData}</p>
          <p class="note" style={{ marginTop: 4 }}>{t.waitNewYear}</p>
        </div>
      ) : items.length === 0 ? (
        <p class="none-big">{t.noCollectionBig}</p>
      ) : (
        <>
          <div class="chips">
            {items.map((k) => (
              <Chip key={k} k={k} size="huge" />
            ))}
          </div>
          <p class="note" style={{ fontSize: 12, color: 'var(--ink-2)' }}>
            {items.map((k) => t.categoryLabel(k)).join(t.listSep)}
          </p>
        </>
      )}
      {days && covered && <SkipNotes skips={skips} size="big" />}
    </section>
  );
}

function DayCard({
  label,
  date,
  days,
  skips,
  covered,
}: {
  label: string;
  date: string;
  days?: Days;
  skips?: SkipEntry[];
  covered: boolean;
}) {
  const { t } = useI18n();
  const items = days?.[date] ?? [];
  return (
    <section class="card" aria-label={label}>
      <h2 class="day-head" style={{ columnGap: 6 }}>
        <span class="label">{label}</span>
        <span class="date">{t.formatDate(date)}</span>
      </h2>
      {!days ? null : !covered ? (
        <p class="none">{t.noData}</p>
      ) : items.length === 0 ? (
        <p class="none">{t.noCollection}</p>
      ) : (
        <div class="chips">
          {items.map((k) => (
            <Chip key={k} k={k} />
          ))}
        </div>
      )}
      {days && covered && <SkipNotes skips={skips} size="small" />}
    </section>
  );
}

/** いつもなら収集日なのに休みの品目の注意書き。今日は品目の正式名、明日・明後日は短縮名で短く出す */
function SkipNotes({ skips, size }: { skips?: SkipEntry[]; size: 'big' | 'small' }) {
  const { t } = useI18n();
  return (
    <>
      {groupSkips(skips).map((n) => {
        const reason = n.reason && t.skipReason[n.reason];
        if (size === 'small') {
          const labels = n.keys.map((k) => t.categoryShort(k)).join(t.listSep);
          return (
            <p key={n.keys.join()} class="skip-note-small">
              {n.untilMonth ? t.skipShortUntil(labels, n.untilMonth) : t.skipShort(labels, reason)}
            </p>
          );
        }
        const labels = n.keys.map((k) => t.categoryLabel(k)).join(t.listSep);
        return (
          <p key={n.keys.join()} class="skip-note">
            <AlertIcon />
            <span>{n.untilMonth ? t.skipUntil(labels, n.untilMonth, reason!) : t.skipToday(labels, reason)}</span>
          </p>
        );
      })}
    </>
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
  const { t } = useI18n();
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
    <section class="card calendar" aria-label={t.monthCalendar}>
      <div class="cal-head">
        <button type="button" class="icon-btn" aria-label={t.prevMonth} disabled={ymIndex(ym) <= lo} onClick={() => setYm(shiftMonth(ym, -1))}>
          ‹
        </button>
        <h2 aria-live="polite">
          {t.monthTitle(ym.year, ym.month)}
        </h2>
        <button type="button" class="icon-btn" aria-label={t.nextMonth} disabled={ymIndex(ym) >= hi} onClick={() => setYm(shiftMonth(ym, 1))}>
          ›
        </button>
      </div>
      {!monthCovered ? (
        <p class="cal-empty">
          {t.noMonthData}
          {afterData && (
            <>
              <br />
              {t.waitNewYear}
            </>
          )}
        </p>
      ) : (
        <table class="cal-grid">
          <thead>
            <tr>
              {t.weekdays.map((w, i) => (
                <th key={i} scope="col" class={i === 0 ? 'sun' : i === 6 ? 'sat' : undefined}>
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
