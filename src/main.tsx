import { render } from 'preact';
import { App } from './app.tsx';
import { initInstallPrompt } from './lib/install.ts';
import './styles.css';

initInstallPrompt();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // 登録できなくてもアプリは動く
    });
  });
}

render(<App />, document.getElementById('app')!);
