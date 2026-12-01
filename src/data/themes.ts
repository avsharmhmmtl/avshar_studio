export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
}

export interface FontPreset {
  id: string;
  name: string;
  styleNote: string;
  displayFont: string;
  bodyFont: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'obsidian-black',
    name: 'Obsidyen Siyah',
    description: 'Saf siyah zemin, keskin beyaz tipografi ve kobalt vurgu',
    bgColor: '#050505',
    textColor: '#F4F4F5',
    accentColor: '#3B82F6',
  },
  {
    id: 'crimson-noir',
    name: 'Kömür & Kızıl',
    description: 'Derin siyah arka plan üzerinde çarpıcı kızıl aksan',
    bgColor: '#09090B',
    textColor: '#FAFAFA',
    accentColor: '#E11D48',
  },
  {
    id: 'gold-monolith',
    name: 'Antrasit & Altın',
    description: 'Sıcak koyu antrasit zemin, krem metin ve kehribar vurgu',
    bgColor: '#111110',
    textColor: '#F5F2EB',
    accentColor: '#D97706',
  },
  {
    id: 'midnight-slate',
    name: 'Gece Laciverti',
    description: 'Koyu okyanus laciverti, buz mavisi metin ve camgöbeği',
    bgColor: '#090E1A',
    textColor: '#E2E8F0',
    accentColor: '#06B6D4',
  },
  {
    id: 'emerald-carbon',
    name: 'Karbon & Zümrüt',
    description: 'Mat siyah karbon yüzey ve zümrüt yeşili odak noktası',
    bgColor: '#070A09',
    textColor: '#ECFDF5',
    accentColor: '#10B981',
  },
  {
    id: 'gallery-white',
    name: 'Galeri Beyazı',
    description: 'Aydınlık müze kağıdı zemini ve yüksek kontrastlı mürekkep',
    bgColor: '#FAFAFA',
    textColor: '#111113',
    accentColor: '#2563EB',
  },
];

export const FONT_PRESETS: FontPreset[] = [
  {
    id: 'bricolage',
    name: 'Bricolage + Jakarta',
    styleNote: 'Mimari & Modern',
    displayFont: '"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif',
    bodyFont: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'syne',
    name: 'Syne + Jakarta',
    styleNote: 'Avangart & Cesur',
    displayFont: '"Syne", ui-sans-serif, system-ui, sans-serif',
    bodyFont: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'playfair',
    name: 'Playfair + DM Sans',
    styleNote: 'Editoryal & Lüks',
    displayFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'fraunces',
    name: 'Fraunces + Manrope',
    styleNote: 'Monografi & Sanat',
    displayFont: '"Fraunces", Georgia, serif',
    bodyFont: '"Manrope", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'oswald',
    name: 'Oswald + Public Sans',
    styleNote: 'Yoğun & Brutalist',
    displayFont: '"Oswald", ui-sans-serif, system-ui, sans-serif',
    bodyFont: '"Public Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'cormorant',
    name: 'Cormorant + Urbanist',
    styleNote: 'Zarif & Galeri',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Urbanist", ui-sans-serif, system-ui, sans-serif',
  },
];

export function getFontPreset(fontId?: string): FontPreset {
  return FONT_PRESETS.find((f) => f.id === fontId) || FONT_PRESETS[0];
}

/**
 * Returns #09090B or #FFFFFF depending on which gives higher contrast against hexColor.
 */
export function getContrastTextForHex(hexColor: string): string {
  const clean = hexColor.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.42 ? '#09090B' : '#FFFFFF';
}
