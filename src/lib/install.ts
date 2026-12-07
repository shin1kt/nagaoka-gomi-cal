import { useEffect, useState } from 'preact/hooks';

/**
 * ホーム画面への追加。
 * - Android の Chrome 系: beforeinstallprompt を保持しておき、ボタンで標準の確認を出す
 * - iPhone / iPad: API が無いため手順を案内する
 * - すでにホーム画面から開いている・非対応の環境: 何も出さない
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

/** 起動直後に届くことがあるため、描画前に登録する */
export function initInstallPrompt(): void {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // ブラウザ任せのミニバーを出さず、こちらのボタンから出す
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    notify();
  });
}

export function isStandalone(): boolean {
  return (
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIos(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints): boolean {
  // iPadOS は Mac として名乗るためタッチ対応で見分ける
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
}

export type InstallMode = 'prompt' | 'ios' | null;

export function useInstall(): { mode: InstallMode; install: () => Promise<void> } {
  const [, rerender] = useState(0);
  useEffect(() => {
    const f = () => rerender((n) => n + 1);
    listeners.add(f);
    return () => void listeners.delete(f);
  }, []);

  let mode: InstallMode = null;
  if (!installed && !isStandalone()) {
    if (deferred) mode = 'prompt';
    else if (isIos()) mode = 'ios';
  }

  const install = async () => {
    if (!deferred) return;
    const e = deferred;
    deferred = null; // prompt() は 1 回しか使えない
    await e.prompt();
    const { outcome } = await e.userChoice;
    if (outcome === 'accepted') installed = true;
    notify();
  };

  return { mode, install };
}
