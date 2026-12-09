import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { CATEGORY_BY_KEY, type CategoryKey } from './shared/categories.ts';
import { calendarNameEn, regionNameEn } from './shared/areaId.ts';

export type Lang = 'ja' | 'en';
export const LANGS: Lang[] = ['ja', 'en'];

const KEY = 'nagaoka-gomi-cal:lang';

/**
 * 表示言語を決める：保存済みの選択 > ブラウザの言語（ja / en のうち先に現れた方） > 日本語
 */
export function detectLang(
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined' ? null : localStorage,
  languages: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language],
): Lang {
  try {
    const saved = storage?.getItem(KEY);
    if (saved === 'ja' || saved === 'en') return saved;
  } catch {
    // localStorage が使えない環境
  }
  for (const l of languages) {
    const base = l.toLowerCase().split('-')[0];
    if (base === 'ja' || base === 'en') return base;
  }
  return 'ja';
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // 保存できなくても表示は切り替える
  }
}

const ja = {
  appName: '長岡市ごみカレンダー',
  langName: '日本語',
  listSep: '、',
  switchTo: '日本語に切り替え',
  loadError: 'データを読み込めませんでした。通信状況を確認して再読み込みしてください。',
  loading: '読み込み中…',
  settings: '地域の設定',
  addArea: '地域を追加',
  areasNav: '地域',
  collectionOf: (town: string) => `${town}の収集日`,
  today: '今日',
  tomorrow: '明日',
  dayAfter: '明後日',
  nextDays: '明日と明後日',
  noData: 'データなし',
  waitNewYear: '新年度のデータが公開されるまでお待ちください。',
  noCollectionBig: '収集はありません',
  noCollection: '収集なし',
  // いつもなら収集日なのに休みの日の注意書き（labels は品目名を listSep でつないだもの）
  skipReason: { fifth: '第5週', newYear: '年末年始', winter: '冬期休止', season: '休止期間' },
  skipToday: (labels: string, reason?: string) => `いつもの${labels}は、今日は収集がありません${reason ? `（${reason}）` : ''}`,
  skipUntil: (labels: string, month: number, reason: string) => `${labels}は、${month}月まで収集がありません（${reason}）`,
  skipShort: (labels: string, reason?: string) => `※ ${labels} はお休み${reason ? `（${reason}）` : ''}`,
  skipShortUntil: (labels: string, month: number) => `※ ${labels} は${month}月までお休み`,
  monthCalendar: '月カレンダー',
  prevMonth: '前の月',
  nextMonth: '次の月',
  monthTitle: (y: number, m: number) => `${y}年${m}月`,
  noMonthData: 'この月のデータはありません。',
  weekdays: ['日', '月', '火', '水', '木', '金', '土'],
  legend: '凡例',
  addToCalendar: 'カレンダーアプリに登録',
  addToHome: 'ホーム画面に追加',
  iosGuideTitle: 'ホーム画面に追加する方法',
  iosSteps: [
    '共有ボタンをタップします（iPhone の Safari は画面の下、iPad は右上）。',
    'メニューを下にスクロールして「ホーム画面に追加」を選びます。',
    '右上の「追加」をタップします。',
  ],
  iosNote: 'ホーム画面のアイコンから、アプリのようにすぐ開けるようになります。',
  close: '閉じる',
  source: '出典：',
  sourceSuffix: (license: string) => `（${license}）を加工して作成。`,
  updatedAt: (d: string) => `データ更新日 ${d.replace(/-/g, '/')}・正確な情報は市の公式情報をご確認ください。`,
  formatDate: (iso: string) => {
    const [, m, d] = iso.split('-').map(Number);
    return `${m}/${d}（${ja.weekdays[weekdayOf(iso)]}）`;
  },
  // 地域設定
  setupTitle: 'お住まいの地域を設定',
  setupLead: 'ごみ収集の地区を選びます。実家や職場など、複数選べます。',
  back: '戻る',
  locate: '現在地から探す',
  locating: '現在地を確認しています…',
  or: 'または',
  searchLabel: '町名で検索',
  searchPlaceholder: '例：青木町、あおき、aoki',
  browseRegions: '地域の一覧から選ぶ',
  candidates: (n: number) => `候補 ${n}件`,
  notFound: '見つかりませんでした。町名の一部（例：「青木」「あお」「ao」）で検索するか、地域の一覧から選んでください。',
  townNote: '町内会名は長岡市の資料に基づきます。読みはデジタル庁「アドレス・ベース・レジストリ」（CC BY 4.0）等を加工したもので、一部推定を含みます。',
  picked: '選択中',
  none: 'なし',
  unpick: (town: string) => `${town}を選択から外す`,
  showAreas: (n: number) => `${n}件の地域で表示する`,
  chooseArea: '地域を選んでください',
  areasLoadError: '地域データを読み込めませんでした。',
  geo: {
    unsupported: 'この端末では位置情報を使えません。町名で検索してください。',
    denied: '位置情報の利用が許可されていません。町名で検索してください。',
    outside: '現在地が長岡市外のようです。町名で検索してください。',
    failed: '現在地の町名を取得できませんでした。町名で検索してください。',
  },
  // 登録
  exportLead: '収集日を、ふだん使っているカレンダーに予定として表示できます。市のデータが更新されると自動で反映されます（反映まで最大1日ほど）。',
  exportArea: '登録する地区',
  addGoogle: 'Googleカレンダーに追加',
  addApple: 'iPhone・Macのカレンダーに追加',
  exportNote: '開いた画面で「追加」「照会」を押すと登録されます。予定は1日1件、「燃える」「不燃・びん缶」のように表示されます。',
  otherApps: 'その他のカレンダーアプリ',
  copy: 'コピー',
  copied: 'コピー済み',
  pasteNote: 'カレンダーアプリの「URLで購読」に貼り付けてください。',
  download: '.ics ファイルをダウンロード',
  downloadNote: 'ダウンロードした場合は自動更新されません。',
  // データ由来の名前
  categoryShort: (k: CategoryKey) => CATEGORY_BY_KEY[k].short as string,
  categoryLabel: (k: CategoryKey) => CATEGORY_BY_KEY[k].label as string,
  calendarName: (_id: string, name?: string) => name ?? '',
  shortCalendarName: (_id: string, name?: string) => (name ?? '').replace('地域', ''),
  regionName: (region: string) => `${region}地域`,
  regionButton: (region: string) => region,
  attribution: (ja: string) => ja,
};

export type Messages = typeof ja;

const EN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const en: Messages = {
  appName: 'Nagaoka Garbage Calendar',
  langName: 'English',
  listSep: ' / ',
  switchTo: 'Switch to English',
  loadError: 'Could not load data. Please check your connection and reload.',
  loading: 'Loading…',
  settings: 'Area settings',
  addArea: 'Add an area',
  areasNav: 'Areas',
  collectionOf: (town) => `Collection days for ${town}`,
  today: 'Today',
  tomorrow: 'Tomorrow',
  dayAfter: 'Day after',
  nextDays: 'Tomorrow and the day after',
  noData: 'No data',
  waitNewYear: 'Data for the new fiscal year has not been published yet. Please check back later.',
  noCollectionBig: 'No collection today',
  noCollection: 'No collection',
  skipReason: { fifth: '5th week', newYear: 'New Year holidays', winter: 'winter break', season: 'seasonal break' },
  skipToday: (labels, reason) => `Your usual ${labels} collection is not held today${reason ? ` (${reason})` : ''}`,
  skipUntil: (labels, month, reason) => `No ${labels} collection until ${EN_MONTHS[month - 1]} (${reason})`,
  skipShort: (labels, reason) => `※ No ${labels}${reason ? ` (${reason})` : ''}`,
  skipShortUntil: (labels, month) => `※ No ${labels} until ${EN_MONTHS[month - 1].slice(0, 3)}`,
  monthCalendar: 'Monthly calendar',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  monthTitle: (y, m) => `${EN_MONTHS[m - 1]} ${y}`,
  noMonthData: 'No data for this month.',
  weekdays: EN_WEEKDAYS,
  legend: 'Legend',
  addToCalendar: 'Add to your calendar app',
  addToHome: 'Add to Home Screen',
  iosGuideTitle: 'How to add to your Home Screen',
  iosSteps: [
    'Tap the Share button (at the bottom in Safari on iPhone, top right on iPad).',
    'Scroll down and choose “Add to Home Screen”.',
    'Tap “Add” in the top right corner.',
  ],
  iosNote: 'You can then open it from the icon on your Home Screen, just like an app.',
  close: 'Close',
  source: 'Source: ',
  sourceSuffix: (license) => ` (${license}), modified.`,
  updatedAt: (d) => `Data updated ${d}. Please check official city information for accuracy.`,
  formatDate: (iso) => {
    const [, m, d] = iso.split('-').map(Number);
    return `${EN_WEEKDAYS[weekdayOf(iso)]}, ${EN_MONTHS[m - 1].slice(0, 3)} ${d}`;
  },
  setupTitle: 'Choose your area',
  setupLead: 'Select your garbage collection area. You can choose more than one (e.g. home and work).',
  back: 'Back',
  locate: 'Use my current location',
  locating: 'Checking your location…',
  or: 'or',
  searchLabel: 'Search by town name',
  searchPlaceholder: 'e.g. aoki or 青木町',
  browseRegions: 'Browse by district',
  candidates: (n) => `${n} result${n === 1 ? '' : 's'}`,
  notFound: 'No matches. Try the start of the town name in romaji (e.g. “ao” for 青木町) or browse by district.',
  townNote: 'Town names follow Nagaoka City’s official list. Readings are based on the Digital Agency’s Address Base Registry (CC BY 4.0) and partly estimated.',
  picked: 'Selected',
  none: 'None',
  unpick: (town) => `Remove ${town}`,
  showAreas: (n) => `Show ${n} area${n === 1 ? '' : 's'}`,
  chooseArea: 'Choose an area',
  areasLoadError: 'Could not load area data.',
  geo: {
    unsupported: 'Location is not available on this device. Please search by town name.',
    denied: 'Location permission was denied. Please search by town name.',
    outside: 'You appear to be outside Nagaoka City. Please search by town name.',
    failed: 'Could not find your town from your location. Please search by town name.',
  },
  exportLead: 'Show collection days as events in the calendar app you already use. Updates from the city are reflected automatically (may take up to a day).',
  exportArea: 'Area to add',
  addGoogle: 'Add to Google Calendar',
  addApple: 'Add to iPhone / Mac Calendar',
  exportNote: 'Tap “Add” or “Subscribe” on the screen that opens. There is one event per day, such as “Burn” or “Non-burn / Cans”.',
  otherApps: 'Other calendar apps',
  copy: 'Copy',
  copied: 'Copied',
  pasteNote: 'Paste this into your calendar app’s “subscribe by URL” option.',
  download: 'Download .ics file',
  downloadNote: 'A downloaded file will not update automatically.',
  categoryShort: (k) => CATEGORY_BY_KEY[k].en.short,
  categoryLabel: (k) => CATEGORY_BY_KEY[k].en.label,
  calendarName: (id) => calendarNameEn(id),
  shortCalendarName: (id) => calendarNameEn(id),
  regionName: (region) => regionNameEn(region),
  regionButton: (region) => regionNameEn(region),
  attribution: () => 'Nagaoka City “Garbage Collection Calendar by Area”',
};

function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

export const MESSAGES: Record<Lang, Messages> = { ja, en };

export const I18nContext = createContext<{ lang: Lang; t: Messages; setLang: (l: Lang) => void }>({
  lang: 'ja',
  t: ja,
  setLang: () => {},
});

export const useI18n = () => useContext(I18nContext);
