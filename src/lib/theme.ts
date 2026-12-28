import { Platform } from 'react-native';

export type ColorScheme = 'light' | 'dark';

const LIGHT = {
  bg: '#e3e9f2', surface: 'rgba(255, 255, 255, 0.94)', surface1: '#f1f5f9', surface2: '#dfe6f0',
  border: 'rgba(148, 163, 184, 0.38)', border2: 'rgba(100, 116, 139, 0.42)',
  text: '#0f172a', text2: '#475569', text3: '#7c8ba1',
  accent: '#2563eb', accentBg: 'rgba(37, 99, 235, 0.14)',
  danger: '#dc2626', dangerBg: 'rgba(220, 38, 38, 0.10)',
  green: '#16a34a', greenBg: 'rgba(22, 163, 74, 0.12)', greenBorder: 'rgba(22, 163, 74, 0.35)',
  orange: '#d97706', orangeBg: 'rgba(217, 119, 6, 0.12)', orangeBorder: 'rgba(217, 119, 6, 0.35)',
  upiTagBg: 'rgba(37, 99, 235, 0.12)', upiTagText: '#1d4ed8',
  ccTagBg: 'rgba(124, 58, 237, 0.12)', ccTagText: '#6d28d9',
  catTagBg: 'rgba(22, 163, 74, 0.12)', catTagText: '#15803d',
  splitTagBg: '#e8eef6', splitTagText: '#334155',
  glassHighlight: '#ffffff',
  glassShadow: '0 8px 28px rgba(15, 23, 42, 0.10), inset 0 1px 0 #ffffff',
};

const DARK = {
  bg: '#060911', surface: 'rgba(20, 27, 42, 0.92)', surface1: '#0d121d', surface2: '#1d273b',
  border: 'rgba(255, 255, 255, 0.12)', border2: 'rgba(255, 255, 255, 0.22)',
  text: '#f8fafc', text2: '#94a3b8', text3: '#64748b',
  accent: '#4d8ef8', accentBg: 'rgba(77, 142, 248, 0.20)',
  danger: '#f87171', dangerBg: 'rgba(248, 113, 113, 0.14)',
  green: '#34d399', greenBg: 'rgba(52, 211, 153, 0.14)', greenBorder: 'rgba(52, 211, 153, 0.35)',
  orange: '#fbbf24', orangeBg: 'rgba(251, 191, 36, 0.14)', orangeBorder: 'rgba(251, 191, 36, 0.35)',
  upiTagBg: 'rgba(77, 142, 248, 0.20)', upiTagText: '#7cb3ff',
  ccTagBg: 'rgba(139, 92, 246, 0.20)', ccTagText: '#c4b5fd',
  catTagBg: 'rgba(52, 211, 153, 0.16)', catTagText: '#34d399',
  splitTagBg: '#1b2436', splitTagText: '#cbd5e1',
  glassHighlight: 'rgba(255, 255, 255, 0.20)',
  glassShadow: '0 10px 32px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
};

export type ThemeColors = typeof LIGHT;

export function getTheme(scheme: ColorScheme | null | undefined): ThemeColors {
  return scheme === 'dark' ? DARK : LIGHT;
}

const CAT_LIGHT: Record<string, { bg: string; text: string }> = {
  Food:          { bg: '#E1F5EE', text: '#0F6E56' },
  Travel:        { bg: '#E6F1FB', text: '#0C447C' },
  Shopping:      { bg: '#FBEAF0', text: '#72243E' },
  Entertainment: { bg: '#EEEDFE', text: '#3C3489' },
  Utilities:     { bg: '#FAEEDA', text: '#633806' },
  Medical:       { bg: '#FCEBEB', text: '#791F1F' },
  Rent:          { bg: '#EAF3DE', text: '#27500A' },
  Other:         { bg: '#F1EFE8', text: '#444441' },
};

const CAT_DARK: Record<string, { bg: string; text: string }> = {
  Food:          { bg: '#0f2a1c', text: '#3ecf8a' },
  Travel:        { bg: '#0e1f38', text: '#6da8f8' },
  Shopping:      { bg: '#2a1020', text: '#e080a8' },
  Entertainment: { bg: '#1a1638', text: '#9488f0' },
  Utilities:     { bg: '#281c08', text: '#f0a838' },
  Medical:       { bg: '#2a1212', text: '#f07878' },
  Rent:          { bg: '#141e08', text: '#90c840' },
  Other:         { bg: '#1e1e1c', text: '#a8a8a4' },
};

export function catStyle(
  name: string,
  scheme: ColorScheme | null | undefined = 'light'
): { bg: string; text: string } {
  const map = scheme === 'dark' ? CAT_DARK : CAT_LIGHT;
  return map[name] ?? (scheme === 'dark' ? CAT_DARK.Other : CAT_LIGHT.Other);
}

export function fmt(n: number): string {
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export const RADIUS = { sm: 10, md: 14, lg: 16, xl: 20, pill: 24 };
export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export function glossyCard(C: ThemeColors): any {
  return {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderTopColor: C.glassHighlight,
    ...(Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(18px) saturate(160%)',
          WebkitBackdropFilter: 'blur(18px) saturate(160%)',
          boxShadow: C.glassShadow,
        }
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.16,
          shadowRadius: 12,
          elevation: 4,
        }),
  };
}

/** Legacy export for backward compat */
export const COLORS = LIGHT;
