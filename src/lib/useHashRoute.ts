import { useEffect, useState } from 'preact/hooks';

export type Route = 'main' | 'setup' | 'export';

const parse = (): Route => {
  const h = location.hash.replace(/^#\/?/, '');
  return h === 'setup' || h === 'export' ? h : 'main';
};

/** ハッシュでの画面切替（端末の戻る操作に対応させるため） */
export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return [route, (r) => (location.hash = r === 'main' ? '' : `/${r}`)];
}
