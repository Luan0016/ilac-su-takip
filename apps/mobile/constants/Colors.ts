// Calm palettes: neutral grey-blue surfaces, one muted teal accent, softened status colours.
// Blue is kept only for water. Text/background pairs meet WCAG AA (4.5:1); icons meet 3:1.
const dark = {
  text: '#E4E7EA', // off-white: less glare than pure white on a dark surface
  muted: '#9AA3AC',
  background: '#15181B',
  card: '#1C2024',
  cardRaised: '#23282D',
  border: '#2D3339',
  tint: '#6DBBA9',
  tintSoft: '#213531',
  onTint: '#0F1A18',
  hero: '#2B4540',
  heroText: '#E4EFEC',
  water: '#82AEDB',
  danger: '#E08A8A',
  success: '#7CC59B',
  warning: '#DDB16B',
  warningSoft: '#2E2A20',
  tabIconDefault: '#737D86',
  tabIconSelected: '#6DBBA9',
};

const light: typeof dark = {
  text: '#1E2428',
  muted: '#5F6A73',
  background: '#F4F5F6',
  card: '#FFFFFF',
  cardRaised: '#F8F9FA',
  border: '#E0E4E7',
  tint: '#2A7263',
  tintSoft: '#E2EFEB',
  onTint: '#FFFFFF',
  hero: '#2A7263',
  heroText: '#FFFFFF',
  water: '#3A75B0',
  danger: '#B84A47',
  success: '#2D7A57',
  warning: '#94650F',
  warningSoft: '#FAF2E1',
  tabIconDefault: '#7F8A93',
  tabIconSelected: '#2A7263',
};

export type ThemeMode = 'dark' | 'light';
export default { light, dark };
