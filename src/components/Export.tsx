import { useState } from 'preact/hooks';
import { useI18n } from '../i18n.ts';
import { icsUrl } from '../lib/data.ts';
import type { Selection } from '../lib/storage.ts';
import { BackIcon, CalendarIcon, DownloadIcon, PhoneIcon } from './icons.tsx';
import { LangSwitch } from './LangSwitch.tsx';

interface Props {
  selections: Selection[];
  initialIndex: number;
  onBack: () => void;
}

export function Export({ selections, initialIndex, onBack }: Props) {
  const { t, lang } = useI18n();
  // 同じ地区を複数選んでいても登録先は地区単位
  const ids = [...new Set(selections.map((s) => s.calendarId))];
  const labelOf = (id: string) => selections.filter((s) => s.calendarId === id).map((s) => s.town).join('・');
  const [id, setId] = useState(selections[initialIndex]?.calendarId ?? ids[0]);
  const [copied, setCopied] = useState(false);

  const https = icsUrl(id, lang);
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '0 -8px 0 -10px' }}>
        <button type="button" class="icon-btn" aria-label={t.back} onClick={onBack}>
          <BackIcon />
        </button>
        <h1 style={{ flex: 1 }}>{t.addToCalendar}</h1>
        <LangSwitch />
      </div>

      <p class="lead" style={{ margin: 0, lineHeight: 1.65 }}>
        {t.exportLead}
      </p>

      {ids.length > 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 700 }} id="seg-label">
            {t.exportArea}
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
          {t.addGoogle}
        </a>
        <a class="btn btn-outline" href={webcal}>
          <PhoneIcon />
          {t.addApple}
        </a>
        <p class="note">
          {t.exportNote}
        </p>
      </div>

      <div class="card">
        <span style={{ fontSize: 13, fontWeight: 700 }}>{t.otherApps}</span>
        <div class="url-row">
          <code>{https}</code>
          <button type="button" class="btn btn-plain" style={{ height: 44, fontSize: 13 }} onClick={copy}>
            {copied ? t.copied : t.copy}
          </button>
        </div>
        <p class="note">{t.pasteNote}</p>
        <a href={https} download={`${id}.ics`} style={{ fontSize: 13, fontWeight: 700, padding: '8px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
          <DownloadIcon />
          {t.download}
        </a>
        <p class="note" style={{ marginTop: -6 }}>
          {t.downloadNote}
        </p>
      </div>
    </div>
  );
}
