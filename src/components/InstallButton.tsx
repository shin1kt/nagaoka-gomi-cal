import { useRef } from 'preact/hooks';
import { useI18n } from '../i18n.ts';
import { useInstall } from '../lib/install.ts';
import { AddHomeIcon, ShareIcon } from './icons.tsx';

/** ホーム画面に追加。対応環境でだけ表示する（Android は標準の確認、iPhone は手順の案内） */
export function InstallButton() {
  const { t } = useI18n();
  const { mode, install } = useInstall();
  const dialog = useRef<HTMLDialogElement>(null);
  if (!mode) return null;

  return (
    <>
      <button
        type="button"
        class="btn btn-plain"
        style={{ width: '100%' }}
        onClick={() => (mode === 'prompt' ? install() : dialog.current?.showModal())}
      >
        <AddHomeIcon />
        {t.addToHome}
      </button>
      {mode === 'ios' && (
        <dialog ref={dialog} class="sheet" aria-labelledby="ios-guide-title" onClick={(e) => e.target === dialog.current && dialog.current?.close()}>
          <h2 id="ios-guide-title">{t.iosGuideTitle}</h2>
          <ol>
            {t.iosSteps.map((step, i) => (
              <li key={i}>
                {i === 0 && (
                  <span class="share-mark">
                    <ShareIcon />
                  </span>
                )}
                {step}
              </li>
            ))}
          </ol>
          <p class="note">{t.iosNote}</p>
          <form method="dialog">
            <button class="btn btn-primary" style={{ width: '100%' }}>
              {t.close}
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
