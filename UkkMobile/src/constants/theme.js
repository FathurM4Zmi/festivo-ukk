export const COLORS = {
  // Merek — palet Neon Afterglow: midnight, violet elektrik, magenta, lime
  primary: '#8B5CF6',
  primaryDark: '#6D4AFF',
  primaryLight: '#B7A6FF',
  secondary: '#FF3D9A',
  accent: '#D7FF4F',
  accentOrange: '#FF3D9A',

  // Permukaan
  background: '#08060F',
  surface: '#120E26',
  surfaceLight: '#1A1535',
  card: '#120E26',
  cardLight: '#191433',

  // Teks
  text: '#F5F2FF',
  textSecondary: '#B9B3DA',
  textMuted: '#807AA6',
  textDark: '#F5F2FF',

  // Status
  success: '#34D399',
  warning: '#FBBF24',
  error: '#FB7185',
  info: '#3DE0FF',

  gold: '#FBBF24',
  silver: '#C7CBE0',
  bronze: '#E0A06A',

  // Garis
  border: '#2A2448',
  borderLight: '#221D3D',
  overlay: 'rgba(4,3,10,0.72)',

  // Alias lama agar komponen lama tetap jalan
  glass: '#171232',
  glassStrong: '#171232',
  glassSoft: '#171232',
  hairline: '#241F40',
  hairlineStrong: '#332B55',
  scrim: 'rgba(4,3,10,0.6)',

  // Gradient neon
  gradientPrimary: ['#7C5CFF', '#FF3D9A'],
  gradientSecondary: ['#FF3D9A', '#FF7A59'],
  gradientAccent: ['#1A1535', '#1A1535'],
  gradientDark: ['#120E26', '#120E26'],
  gradientCard: ['#1A1535', '#120E26'],
  gradientGold: ['#D7FF4F', '#3DE0FF'],
};

export const GRADIENTS = {
  screen: ['#0B0818', '#08060F'],
  header: ['#0E0B1F', '#0E0B1F'],
  headerCool: ['#0E0B1F', '#0E0B1F'],
  card: ['#1A1535', '#120E26'],
  tabBar: ['#0E0B1F', '#0E0B1F'],
  heroScrim: ['rgba(8,6,15,0.05)', 'rgba(8,6,15,0.5)', 'rgba(8,6,15,0.92)'],
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  sizes: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 22,
    xxxl: 28,
    display: 36,
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 40,
};

// Sudut membulat modern
export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 26,
  full: 999,
};

// Bayangan gelap dengan pendaran violet halus
export const SHADOWS = {
  small: {
    shadowColor: '#7C5CFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 2,
  },
  medium: {
    shadowColor: '#7C5CFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 5,
  },
  large: {
    shadowColor: '#7C5CFF',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 26,
    elevation: 10,
  },
  soft: {
    shadowColor: '#7C5CFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 1,
  },
  float: {
    shadowColor: '#FF3D9A',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 12,
  },
};
