import { useState } from 'preact/hooks';
import { icsUrl } from '../lib/data.ts';
import type { Selection } from '../lib/storage.ts';
import { BackIcon, CalendarIcon, DownloadIcon, PhoneIcon } from './icons.tsx';

interface Props {
  selections: Selection[];
  initialIndex: number;
  onBack: () => void;
}

export function Export({ selections, initialIndex, onBack }: Props) {
  // 同じ地区を複数選んでいても登録先は地区単位
  const ids = [...new Set(selections.map((s) => s.calendarId))];
  const labelOf = (id: string) => selections.filter((s) => s.calendarId === id).map((s) => s.town).join('・');
  const [id, setId] = useState(selections[initialIndex]?.calendarId ?? ids[0]);
  const [copied, setCopied] = useState(false);

  const https = icsUrl(id);
  const webcal = https.replace(/^https?:/, 'webcal:');
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(https);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div class="export">
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: -10 }}>
        <button type="button" class="icon-btn" aria-label="戻る" onClick={onBack}>
          <BackIcon />
        </button>
        <h1>カレンダーアプリに登録</h1>
      </div>

      <p class="lead" style={{ margin: 0, lineHeight: 1.65 }}>
        収集日を、ふだん使っているカレンダーに予定として表示できます。市のデータが更新されると自動で反映されます（反映まで最大1日ほど）。
      </p>

      {ids.length > 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 700 }} id="seg-label">
            登録する地区
          </span>
          <div class="seg" role="radiogroup" aria-labelledby="seg-label">
            {ids.map((x) => (
              <button type="button" role="radio" key={x} aria-checked={x === id} onClick={() => setId(x)}>
                {labelOf(x)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div class="card">
        <a class="btn btn-primary" href={google} target="_blank" rel="noopener">
          <CalendarIcon />
          Googleカレンダーに追加
        </a>
        <a class="btn btn-outline" href={webcal}>
          <PhoneIcon />
          iPhone・Macのカレンダーに追加
        </a>
        <p class="note">
          開いた画面で「追加」「照会」を押すと登録されます。予定は1日1件、「燃える」「不燃・びん缶」のように表示されます。
        </p>
      </div>

      <div class="card">
        <span style={{ fontSize: 13, fontWeight: 700 }}>その他のカレンダーアプリ</span>
        <div class="url-row">
          <code>{https}</code>
          <button type="button" class="btn btn-plain" style={{ height: 44, fontSize: 13 }} onClick={copy}>
            {copied ? 'コピー済み' : 'コピー'}
          </button>
        </div>
        <p class="note">カレンダーアプリの「URLで購読」に貼り付けてください。</p>
        <a href={https} download={`${id}.ics`} style={{ fontSize: 13, fontWeight: 700, padding: '8px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
          <DownloadIcon />
          .ics ファイルをダウンロード
        </a>
        <p class="note" style={{ marginTop: -6 }}>
          ダウンロードした場合は自動更新されません。
        </p>
      </div>
    </div>
  );
}
