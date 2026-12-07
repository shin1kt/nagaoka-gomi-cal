/** 利用者の設定。localStorage にのみ保存し、外部には送らない */
export interface Selection {
  calendarId: string;
  town: string;
  region: string;
}

export interface Settings {
  selections: Selection[];
  activeIndex: number;
}

const KEY = 'nagaoka-gomi-cal:v1';

export function loadSettings(storage: Storage = localStorage): Settings {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return { selections: [], activeIndex: 0 };
    const v = JSON.parse(raw) as Partial<Settings>;
    const selections = Array.isArray(v.selections)
      ? v.selections.filter((s): s is Selection => typeof s?.calendarId === 'string' && typeof s?.town === 'string')
      : [];
    const activeIndex = Math.min(Math.max(0, Number(v.activeIndex) || 0), Math.max(0, selections.length - 1));
    return { selections, activeIndex };
  } catch {
    return { selections: [], activeIndex: 0 };
  }
}

export function saveSettings(s: Settings, storage: Storage = localStorage): void {
  storage.setItem(KEY, JSON.stringify(s));
}

export const selectionKey = (s: Selection) => `${s.calendarId}\t${s.region}\t${s.town}`;
