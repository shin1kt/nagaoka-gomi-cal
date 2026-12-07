import { useI18n } from '../i18n.ts';
import { CATEGORY_BY_KEY, type CategoryKey } from '../shared/categories.ts';

export function Chip({ k, size = 'normal' }: { k: CategoryKey; size?: 'huge' | 'normal' | 'small' }) {
  const { t } = useI18n();
  const c = CATEGORY_BY_KEY[k];
  const cls = size === 'huge' ? 'chip chip-huge' : size === 'small' ? 'chip-small' : 'chip';
  return (
    <span class={cls} style={{ background: c.bg, color: c.fg }} title={t.categoryLabel(k)}>
      {t.categoryShort(k)}
    </span>
  );
}
