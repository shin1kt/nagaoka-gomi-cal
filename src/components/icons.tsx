const base = { fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' } as const;

export const GearIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" stroke-width="1.8" {...base}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);
export const PlusIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" stroke-width="2" {...base}><path d="M12 5v14M5 12h14" /></svg>
);
export const PinIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" stroke-width="1.8" {...base}>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
export const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2" {...base} stroke="#5b6774"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
export const BackIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" stroke-width="2" {...base}><path d="M15 5l-7 7 7 7" /></svg>
);
export const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="1.8" {...base}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>
);
export const PhoneIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="1.8" {...base}><rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M11 18h2" /></svg>
);
export const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" stroke-width="2" {...base}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
);
export const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" stroke-width="2.2" {...base}><path d="M7 7l10 10M17 7L7 17" /></svg>
);
export const GlobeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="1.8" {...base}>
    <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);
export const AddHomeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="1.8" {...base}>
    <rect x="5" y="2" width="14" height="20" rx="2.5" /><path d="M12 8.5v7M8.5 12h7" />
  </svg>
);
export const ShareIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" stroke-width="1.8" {...base}>
    <path d="M12 3v12M8 7l4-4 4 4" /><path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2" />
  </svg>
);
export const AlertIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2" {...base} class="skip-icon">
    <path d="M12 3 2 20h20L12 3z" /><path d="M12 10v4" /><path d="M12 17.5v.01" />
  </svg>
);
