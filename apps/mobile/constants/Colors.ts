// Two themes from the design: deep teal-navy dark (default) and a clean white light theme with the same teal accent.
const dark = {
  text: '#EAF4F4',
  muted: '#8FA7AD',
  background: '#0A1A1F',
  card: '#10262C',
  cardRaised: '#15313A',
  border: '#1F3D45',
  tint: '#2DD4BF',
  tintSoft: '#123B3B',
  onTint: '#062226',
  accentBlue: '#1E88C8',
  danger: '#F06A6A',
  success: '#34D399',
  warning: '#F5B544',
  warningSoft: '#2A2410',
  tabIconDefault: '#6F8A91',
  tabIconSelected: '#2DD4BF',
};

const light: typeof dark = {
  text: '#0F2329',
  muted: '#5C7279',
  background: '#F2F6F7',
  card: '#FFFFFF',
  cardRaised: '#F7FAFA',
  border: '#DCE6E8',
  tint: '#0F9C8C',
  tintSoft: '#DDF3F0',
  onTint: '#FFFFFF',
  accentBlue: '#1E88C8',
  danger: '#D64545',
  success: '#1E8E5A',
  warning: '#B7791F',
  warningSoft: '#FFF6E0',
  tabIconDefault: '#8FA3A9',
  tabIconSelected: '#0F9C8C',
};

export type ThemeMode = 'dark' | 'light';
export default { light, dark };
