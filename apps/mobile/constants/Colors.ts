// Calm health palette: teal primary on soft grey, white surfaces. Dark mode mirrors it.
const tintColorLight = '#0F8B8D';
const tintColorDark = '#4FD1C5';

export default {
  light: {
    text: '#13212B',
    muted: '#5F6F7D',
    background: '#F2F5F8',
    card: '#FFFFFF',
    border: '#DCE3EA',
    tint: tintColorLight,
    tintSoft: '#E3F4F4',
    onTint: '#FFFFFF',
    danger: '#C93B3B',
    success: '#1E8E5A',
    warning: '#B76E00',
    tabIconDefault: '#9AA8B5',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#EAF1F5',
    muted: '#93A4B3',
    background: '#0B1418',
    card: '#14222A',
    border: '#243641',
    tint: tintColorDark,
    tintSoft: '#173A3D',
    onTint: '#0B1418',
    danger: '#FF7B72',
    success: '#4ADE80',
    warning: '#F5B544',
    tabIconDefault: '#5F7383',
    tabIconSelected: tintColorDark,
  },
};
