import { useEffect, useMemo, useState } from 'preact/hooks';
import { Export } from './components/Export.tsx';
import { Main } from './components/Main.tsx';
import { Setup } from './components/Setup.tsx';
import { I18nContext, MESSAGES, detectLang, saveLang, useI18n, type Lang } from './i18n.ts';
import { loadIndex } from './lib/data.ts';
import { loadSettings, saveSettings, selectionKey, type Settings } from './lib/storage.ts';
import { useHashRoute } from './lib/useHashRoute.ts';
import type { DataIndex } from './shared/types.ts';

export function App() {
  const [lang, setLangState] = useState<Lang>(() => detectLang());
  const i18n = useMemo(
    () => ({
      lang,
      t: MESSAGES[lang],
      setLang: (l: Lang) => {
        saveLang(l);
        setLangState(l);
      },
    }),
    [lang],
  );
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = MESSAGES[lang].appName;
  }, [lang]);

  return (
    <I18nContext.Provider value={i18n}>
      <Screens />
    </I18nContext.Provider>
  );
}

function Screens() {
  const { t } = useI18n();
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [route, go] = useHashRoute();
  const [index, setIndex] = useState<DataIndex | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadIndex().then(setIndex, () => setError(true));
  }, []);

  const update = (s: Settings) => {
    saveSettings(s);
    setSettings(s);
  };

  if (error) {
    return (
      <div class="app">
        <p class="message" style={{ margin: 16 }}>
          {t.loadError}
        </p>
      </div>
    );
  }
  if (!index) return <div class="app" aria-busy="true" />;

  const { selections } = settings;

  if (selections.length === 0 || route === 'setup') {
    return (
      <div class="app">
        <Setup
          index={index}
          initial={selections}
          onCancel={selections.length > 0 ? () => go('main') : undefined}
          onDone={(next) => {
            // 選択済みのタブはそのまま、無くなったら先頭へ
            const active = selections[settings.activeIndex];
            const i = active ? next.findIndex((s) => selectionKey(s) === selectionKey(active)) : -1;
            update({ selections: next, activeIndex: Math.max(0, i) });
            go('main');
          }}
        />
      </div>
    );
  }

  if (route === 'export') {
    return (
      <div class="app">
        <Export selections={selections} initialIndex={settings.activeIndex} onBack={() => go('main')} />
      </div>
    );
  }

  return (
    <div class="app">
      <Main
        index={index}
        settings={settings}
        onSelect={(i) => update({ ...settings, activeIndex: i })}
        onSetup={() => go('setup')}
        onExport={() => go('export')}
      />
    </div>
  );
}
