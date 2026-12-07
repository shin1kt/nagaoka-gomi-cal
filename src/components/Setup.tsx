import { useEffect, useMemo, useState } from 'preact/hooks';
import type { AreasFile, DataIndex, TownEntry } from '../shared/types.ts';
import { loadAreas, loadPostal } from '../lib/data.ts';
import { locateTown } from '../lib/geo.ts';
import { asPostalCode, baseName, searchTowns } from '../lib/search.ts';
import { selectionKey, type Selection } from '../lib/storage.ts';
import { BackIcon, CloseIcon, PinIcon, SearchIcon } from './icons.tsx';

interface Props {
  index: DataIndex;
  initial: Selection[];
  onDone: (s: Selection[]) => void;
  onCancel?: () => void;
}

/** 町内会×地区の候補行（同じ町内会が複数地区に属する場合は地区ごとに 1 行） */
const toRows = (towns: TownEntry[]): Selection[] =>
  towns.flatMap((t) => t.calendarIds.map((calendarId) => ({ calendarId, town: t.town, region: t.region })));

const GEO_MESSAGES = {
  unsupported: 'この端末では位置情報を使えません。町名で検索してください。',
  denied: '位置情報の利用が許可されていません。町名で検索してください。',
  outside: '現在地が長岡市外のようです。町名で検索してください。',
  failed: '現在地の町名を取得できませんでした。町名で検索してください。',
} as const;

export function Setup({ index, initial, onDone, onCancel }: Props) {
  const [areas, setAreas] = useState<AreasFile | null>(null);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string | null>(null);
  const [picked, setPicked] = useState<Selection[]>(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [postalTowns, setPostalTowns] = useState<string[] | null>(null);

  useEffect(() => {
    loadAreas(index.fiscalYears[0]).then(setAreas, () => setMessage('地域データを読み込めませんでした。'));
  }, []);

  const postal = asPostalCode(query);
  useEffect(() => {
    setPostalTowns(null);
    if (!postal) return;
    loadPostal().then((map) => setPostalTowns(map ? (map[postal] ?? []) : null));
  }, [postal]);

  const calendarName = useMemo(
    () => Object.fromEntries((areas?.calendars ?? []).map((c) => [c.id, c.name.replace('地域', '')])),
    [areas],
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
    } else setMessage(GEO_MESSAGES[r.reason]);
  };

  const postalNote =
    postal && areas && postalTowns === null
      ? '郵便番号での検索は準備中です。町名で検索してください。'
      : postal && postalTowns?.length === 0
        ? 'この郵便番号は長岡市内で見つかりませんでした。'
        : null;

  return (
    <div class="setup">
      <div class="setup-top">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4 }}>
          {onCancel && (
            <button type="button" class="icon-btn" aria-label="戻る" onClick={onCancel} style={{ marginLeft: -10 }}>
              <BackIcon />
            </button>
          )}
          <div style={{ paddingTop: onCancel ? 8 : 0 }}>
            <h1>お住まいの地域を設定</h1>
            <p class="lead">ごみ収集の地区を選びます。実家や職場など、複数選べます。</p>
          </div>
        </div>

        <button type="button" class="btn btn-outline" onClick={locate} disabled={locating}>
          <PinIcon />
          {locating ? '現在地を確認しています…' : '現在地から探す'}
        </button>
        {message && <p class="message" role="status">{message}</p>}

        <div class="divider">または</div>

        <div class="search">
          <label for="q">郵便番号・町名で検索</label>
          <div class="search-box">
            <SearchIcon />
            <input
              id="q"
              type="search"
              inputMode="search"
              autoComplete="off"
              placeholder="例：940-0083 または 青木町"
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
            <p class="note" style={{ marginBottom: 8 }}>地域の一覧から選ぶ</p>
            <div class="regions">
              {regions.map((r) => (
                <button
                  type="button"
                  key={r}
                  aria-pressed={region === r}
                  style={region === r ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' } : undefined}
                  onClick={() => setRegion(region === r ? null : r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </>
        )}

        {postalNote && <p class="message" style={{ marginTop: 4 }}>{postalNote}</p>}

        {(query.trim() || region) && !postalNote && (
          <p class="note" style={{ margin: '14px 0 6px' }} role="status">
            候補 {rows.length}件
          </p>
        )}
        {rows.length > 0 && (
          <div class="card" style={{ overflow: 'hidden' }}>
            {rows.map((r) => (
              <label class="result" key={selectionKey(r)}>
                <input type="checkbox" checked={pickedKeys.has(selectionKey(r))} onChange={() => toggle(r)} />
                <span class="result-name">
                  <b>{r.town}</b>
                  <span>{r.region}地域</span>
                </span>
                <span class="badge">{calendarName[r.calendarId]}</span>
              </label>
            ))}
          </div>
        )}
        {query.trim() && !postal && rows.length === 0 && areas && (
          <p class="note">見つかりませんでした。町名の一部（例：「青木」）で検索するか、地域の一覧から選んでください。</p>
        )}
        <p class="note" style={{ marginTop: 10 }}>町内会名は長岡市の資料に基づきます。</p>
      </div>

      <div class="setup-bar">
        <div class="picked">
          <span class="note">選択中</span>
          {picked.length === 0 && <span class="note">なし</span>}
          {picked.map((p) => (
            <button
              type="button"
              class="picked-chip"
              key={selectionKey(p)}
              aria-label={`${p.town}を選択から外す`}
              onClick={() => toggle(p)}
            >
              {p.town}（{calendarName[p.calendarId] ?? '…'}）
              <CloseIcon />
            </button>
          ))}
        </div>
        <button type="button" class="btn btn-primary" disabled={picked.length === 0} onClick={() => onDone(picked)}>
          {picked.length ? `${picked.length}件の地域で表示する` : '地域を選んでください'}
        </button>
      </div>
    </div>
  );
}
