/** 長岡市の全国地方公共団体コード（国土地理院逆ジオコーダの muniCd） */
const NAGAOKA_MUNI_CD = '15202';

export type GeoResult =
  | { ok: true; townName: string }
  | { ok: false; reason: 'unsupported' | 'denied' | 'outside' | 'failed' };

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }),
  );
}

/**
 * 現在地の町名を取得する。位置は国土地理院の逆ジオコーダ（キー不要）にのみ送り、保存しない。
 */
export async function locateTown(): Promise<GeoResult> {
  if (!('geolocation' in navigator)) return { ok: false, reason: 'unsupported' };
  let pos: GeolocationPosition;
  try {
    pos = await currentPosition();
  } catch (e) {
    return { ok: false, reason: (e as GeolocationPositionError).code === 1 ? 'denied' : 'failed' };
  }
  try {
    const { latitude, longitude } = pos.coords;
    const res = await fetch(
      `https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat=${latitude}&lon=${longitude}`,
    );
    const json = (await res.json()) as { results?: { muniCd?: string; lv01Nm?: string } };
    const r = json.results;
    if (!r?.muniCd) return { ok: false, reason: 'failed' };
    if (r.muniCd !== NAGAOKA_MUNI_CD) return { ok: false, reason: 'outside' };
    if (!r.lv01Nm || r.lv01Nm === '－') return { ok: false, reason: 'failed' };
    return { ok: true, townName: r.lv01Nm };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
