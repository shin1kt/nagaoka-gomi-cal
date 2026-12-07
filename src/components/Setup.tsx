import { useEffect, useMemo, useState } from 'preact/hooks';
import { useI18n } from '../i18n.ts';
import type { AreasFile, DataIndex, TownEntry } from '../shared/types.ts';
import { loadAreas, loadPostal } from '../lib/data.ts';
import { locateTown } from '../lib/geo.ts';
import { asPostalCode, baseName, searchTowns } from '../lib/search.ts';
import { selectionKey, type Selection } from '../lib/storage.ts';
import { BackIcon, CloseIcon, PinIcon, SearchIcon } from './icons.tsx';
import { LangSwitch } from './LangSwitch.tsx';

interface Props {
  index: DataIndex;
  initial: Selection[];
  onDone: (s: Selection[]) => void;
  onCancel?: () => void;
}

/** 町内会×地区の候補行（同じ町内会が複数地区に属する場合は地区ごとに 1 行） */
const toRows = (towns: TownEntry[]): Selection[] =>
  towns.flatMap((t) => t.calendarIds.map((calendarId) => ({ calendarId, town: t.town, region: t.region })));

export function Setup({ index, initial, onDone, onCancel }: Props) {
  const { t } = useI18n();
  const [areas, setAreas] = useState<AreasFile | null>(null);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string | null>(null);
  const [picked, setPicked] = useState<Selection[]>(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [postalTowns, setPostalTowns] = useState<string[] | null>(null);

  useEffect(() => {
    loadAreas(index.fiscalYears[0]).then(setAreas, () => setMessage(t.areasLoadError));
  }, []);

  const postal = asPostalCode(query);
  useEffect(() => {
    setPostalTowns(null);
    if (!postal) return;
    loadPostal().then((map) => setPostalTowns(map ? (map[postal] ?? []) : null));
  }, [postal]);

  const calendarName = useMemo(
    () => Object.fromEntries((areas?.calendars ?? []).map((c) => [c.id, t.shortCalendarName(c.id, c.name)])),
    [areas, t],
  );
  const regions = useMemo(() => [...new Set((areas?.towns ?? []).map((t) => t.region))], [areas]);

  const rows: Selection[] = useMemo(() => {
    if (!areas) return [];
    if (postal) {
      if (!postalTowns) return [];
      const seen = new Set<string>();
      return toRows(postalTowns.flatMap((name) => searchTowns(areas.towns, name))).filter((r) => {
        const k = selectionKey(r);
        return seen.has(k) ? false : (seen.add(k), true);
      });
    }
    if (query.trim()) return toRows(searchTowns(areas.towns, query));
    if (region) return toRows(areas.towns.filter((t) => t.region === region));
    return [];
  }, [areas, query, region, postal, postalTowns]);

  const pickedKeys = new Set(picked.map(selectionKey));
  const toggle = (r: Selection) =>
    setPicked((p) => (pickedKeys.has(selectionKey(r)) ? p.filter((x) => selectionKey(x) !== selectionKey(r)) : [...p, r]));

  const locate = async () => {
    setLocating(true);
    setMessage(null);
    const r = await locateTown();
    setLocating(false);
    if (r.ok) {
      setRegion(null);
      setQuery(baseName(r.townName) || r.townName);
    } else setMessage(t.geo[r.reason]);
  };

  const postalNote =
    postal && areas && postalTowns === null
      ? t.postalPending
      : postal && postalTowns?.length === 0
        ? t.postalNotFound
        : null;

  return (
    <div class="setup">
      <div class="setup-top">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4 }}>
          {onCancel && (
            <button type="button" class="icon-btn" aria-label={t.back} onClick={onCancel} style={{ marginLeft: -10 }}>
              <BackIcon />
            </button>
          )}
          <div style={{ paddingTop: onCancel ? 8 : 0, flex: 1, minWidth: 0 }}>
            <h1>{t.setupTitle}</h1>
            <p class="lead">{t.setupLead}</p>
          </div>
          <div style={{ marginTop: -6, marginRight: -8 }}>
            <LangSwitch />
          </div>
        </div>

        <button type="button" class="btn btn-outline" onClick={locate} disabled={locating}>
          <PinIcon />
          {locating ? t.locating : t.locate}
        </button>
        {message && <p class="message" role="status">{message}</p>}

        <div class="divider">{t.or}</div>

        <div class="search">
          <label for="q">{t.searchLabel}</label>
          <div class="search-box">
            <SearchIcon />
            <input
              id="q"
              type="search"
              inputMode="search"
              autoComplete="off"
              placeholder={t.searchPlaceholder}
              value={query}
              onInput={(e) => {
                setQuery(e.currentTarget.value);
                setRegion(null);
              }}
            />
          </div>
        </div>
      </div>

      <div class="setup-list">
        {!query.trim() && (
          <>
            <p class="note" style={{ marginBottom: 8 }}>{t.browseRegions}</p>
            <div class="regions">
              {regions.map((r) => (
                <button
                  type="button"
                  key={r}
                  aria-pressed={region === r}
                  style={region === r ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' } : undefined}
                  onClick={() => setRegion(region === r ? null : r)}
                >
                  {t.regionButton(r)}
                </button>
              ))}
            </div>
          </>
        )}

        {postalNote && <p class="message" style={{ marginTop: 4 }}>{postalNote}</p>}

        {(query.trim() || region) && !postalNote && (
          <p class="note" style={{ margin: '14px 0 6px' }} role="status">
            {t.candidates(rows.length)}
          </p>
        )}
        {rows.length > 0 && (
          <div class="card" style={{ overflow: 'hidden' }}>
            {rows.map((r) => (
              <label class="result" key={selectionKey(r)}>
                <input type="checkbox" checked={pickedKeys.has(selectionKey(r))} onChange={() => toggle(r)} />
                <span class="result-name">
                  <b>{r.town}</b>
                  <span>{t.regionName(r.region)}</span>
                </span>
                <span class="badge">{calendarName[r.calendarId]}</span>
              </label>
            ))}
          </div>
        )}
        {query.trim() && !postal && rows.length === 0 && areas && (
          <p class="note">{t.notFound}</p>
        )}
        <p class="note" style={{ marginTop: 10 }}>{t.townNote}</p>
      </div>

      <div class="setup-bar">
        <div class="picked">
          <span class="note">{t.picked}</span>
          {picked.length === 0 && <span class="note">{t.none}</span>}
          {picked.map((p) => (
            <button
              type="button"
              class="picked-chip"
              key={selectionKey(p)}
              aria-label={t.unpick(p.town)}
              onClick={() => toggle(p)}
            >
              {p.town}（{calendarName[p.calendarId] ?? '…'}）
              <CloseIcon />
            </button>
          ))}
        </div>
        <button type="button" class="btn btn-primary" disabled={picked.length === 0} onClick={() => onDone(picked)}>
          {picked.length ? t.showAreas(picked.length) : t.chooseArea}
        </button>
      </div>
    </div>
  );
}
