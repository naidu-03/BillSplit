export type ColorScheme = 'light' | 'dark';

const LIGHT = {
  bg: '#f2f2f0', surface: '#ffffff', surface1: '#f7f7f5', surface2: '#efefec',
  border: '#e8e8e5', border2: '#d0d0cc',
  text: '#1a1a18', text2: '#6b6b68', text3: '#a0a09c',
  accent: '#1a6ef5', accentBg: '#eaf0fe',
  danger: '#d93025', dangerBg: '#fdecea',
  green: '#1a8a4a', greenBg: '#e6f4ea', greenBorder: '#b7dfca',
  orange: '#c47000', orangeBg: '#fff4e0', orangeBorder: '#f0d090',
  upiTagBg: '#eaf0fe', upiTagText: '#1a4da8',
  ccTagBg: '#f0eeff', ccTagText: '#4a3db0',
  catTagBg: '#e6f4ea', catTagText: '#1e6b34',
  splitTagBg: '#f7f7f5', splitTagText: '#6b6b68',
};

const DARK = {
  bg: '#0f0f0e', surface: '#1c1c1a', surface1: '#242422', surface2: '#2c2c29',
  border: '#333330', border2: '#444441',
  text: '#f0f0ec', text2: '#a8a8a4', text3: '#686864',
  accent: '#4d8ef8', accentBg: '#162040',
  danger: '#f5605a', dangerBg: '#2d1414',
  green: '#3ecf72', greenBg: '#0f2a1a', greenBorder: '#1a4a2a',
  orange: '#f0a030', orangeBg: '#2a1e08', orangeBorder: '#4a3410',
  upiTagBg: '#162040', upiTagText: '#6da0f8',
  ccTagBg: '#1e1840', ccTagText: '#9488f0',
  catTagBg: '#0f2a1a', catTagText: '#3ecf72',
  splitTagBg: '#242422', splitTagText: '#a8a8a4',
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

export const RADIUS = { sm: 8, md: 10, lg: 12, xl: 16, pill: 20 };
export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

/** Legacy export for backward compat */
export const COLORS = LIGHT;
