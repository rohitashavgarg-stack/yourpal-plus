// YourPal+ trainer app tokens. Same dark palette as the YourPal member app (src/design-system/tokens/colors.ts, dark).
export const c = {
  bg: '#0E1116',
  card: '#1C212A', // member cardLift
  surface: '#171B22',
  surface2: '#212631',
  surface3: '#2C323E',
  greyFill: '#454D5D',
  line: '#262C37',
  hair: '#262C37',
  chipLine: 'rgba(255,255,255,0.18)',
  cardEdgeFrom: 'rgba(255,255,255,0.09)',
  cardEdgeTo: 'rgba(255,255,255,0.015)',
  glassEdge: 'rgba(255,255,255,0.16)',
  glassFrom: 'rgba(255,255,255,0.16)',
  glassTo: 'rgba(255,255,255,0.04)',
  ink: '#EEF1F6',
  muted: '#9AA3B2',
  accent: '#8FB2FF', // accentText: blue for text and icons
  btn: '#2F6BEA', // the member app's blue: every filled button, bar, switch and the active tab
  ai: '#EC4899', // pink: everything the AI draft flow fills in, in place of the blue
  aiText: '#F58EC2', // the same pink for text and icons
  amber: '#F2B35B',
  good: '#3CCB9A',
  red: '#FF7A70',
  avatar: '#2C323E',
  white: '#FFFFFF',
  dark: '#0B0E14',
  fill: 'rgba(255,255,255,0.07)',
  track: 'rgba(255,255,255,0.10)',
  goodFill: 'rgba(60,203,154,0.14)',
  amberFill: 'rgba(242,179,91,0.14)',
  warnFill: 'rgba(242,179,91,0.12)',
  accentFill: 'rgba(47,107,234,0.22)',
  muteFill: 'rgba(255,255,255,0.06)',
  navBg: 'rgba(30,35,45,0.6)',
  navLine: 'rgba(255,255,255,0.16)',
  shadow: '#000000',
};

// Radius scale from the member app: 12, 14, 18, 22, 24 (card), 28, pill.
export const radii = { sm: 12, tile: 14, md: 18, lg: 22, card: 24, xl: 28, pill: 999, member: 14 };
export const round = (h: number) => h / 2;

// Geist everywhere, as in the member app (headings semibold, titles regular).
export const font = {
  display: 'Anton_400Regular', // tall condensed figures for the member page numbers
  outfit500: 'Geist_500Medium',
  outfit600: 'Geist_600SemiBold',
  geist400: 'Geist_400Regular',
  geist500: 'Geist_500Medium',
  geist600: 'Geist_600SemiBold',
};

export const fontSizes = { xs2: 11, xs: 12, basePlus: 16, sm: 13, md: 14, base: 15, lg: 17, xl: 20, xl3Plus: 28 } as const;

// Page glow colours (rgb) per page.
export const glow = {
  dashboard: '47,107,234',
  members: '30,111,158',
  plans: '66,60,160',
  chat: '23,108,122',
  editor: '48,62,112',
  white: '255,255,255',
  pink: '236,72,153',
};

export type GlowKey = keyof typeof glow;
