import { MESSAGES, useI18n } from '../i18n.ts';
import { GlobeIcon } from './icons.tsx';

/** もう一方の言語名を表示するトグル（2 言語のため） */
export function LangSwitch() {
  const { lang, setLang } = useI18n();
  const next = lang === 'ja' ? 'en' : 'ja';
  return (
    <button
      type="button"
      class="lang-switch"
      lang={next}
      aria-label={MESSAGES[next].switchTo}
      onClick={() => setLang(next)}
    >
      <GlobeIcon />
      {MESSAGES[next].langName}
    </button>
  );
}
