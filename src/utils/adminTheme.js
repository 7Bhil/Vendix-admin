const STORAGE_KEY = 'vendix_admin_theme';

export const ADMIN_THEME_PRESETS = [
  {
    id: 'teal',
    label: 'Teal Vendix',
    primary: '13 148 136',
    hover: '15 118 110',
    soft: '240 253 250',
    swatchClass: 'bg-teal-600',
  },
  {
    id: 'blue',
    label: 'Bleu Royal',
    primary: '37 99 235',
    hover: '29 78 216',
    soft: '239 246 255',
    swatchClass: 'bg-blue-600',
  },
  {
    id: 'emerald',
    label: 'Émeraude',
    primary: '5 150 105',
    hover: '4 120 87',
    soft: '236 253 245',
    swatchClass: 'bg-emerald-600',
  },
  {
    id: 'amber',
    label: 'Ambre',
    primary: '217 119 6',
    hover: '180 83 9',
    soft: '255 251 235',
    swatchClass: 'bg-amber-600',
  },
  {
    id: 'slate',
    label: 'Ardoise',
    primary: '51 65 85',
    hover: '30 41 59',
    soft: '248 250 252',
    swatchClass: 'bg-slate-700',
  },
];

export function getSavedAdminThemeId() {
  try {
    return localStorage.getItem(STORAGE_KEY) || 'teal';
  } catch {
    return 'teal';
  }
}

export function applyAdminTheme(themeId) {
  const preset =
    ADMIN_THEME_PRESETS.find((p) => p.id === themeId) || ADMIN_THEME_PRESETS[0];

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', preset.primary);
    root.style.setProperty('--brand-hover', preset.hover);
    root.style.setProperty('--brand-soft', preset.soft);
  }

  try {
    localStorage.setItem(STORAGE_KEY, preset.id);
  } catch {
    // Ignoré si localStorage indisponible
  }

  return preset.id;
}
