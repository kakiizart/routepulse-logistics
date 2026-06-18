export const C = {
  ink: '#0B0B0C',
  canvas: '#E7E7E9',
  card: '#F4F4F5',
  soft: '#FAFAFA',
  line: '#EEEEEF',
  blueBg: '#E3EDFF',
  blue: '#2F6BE4',
  greenBg: '#DBF4E6',
  green: '#1A9B5C',
  redBg: '#FCE7E7',
  red: '#E5484D',
  muted: '#9AA0A6',
  sub: '#6B7280',
  white: '#FFFFFF',
  inkCard: '#1A1A1C',
  inkSub: '#3A3A3C',
} as const;

export const R = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, full: 999 } as const;

export const shadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 8,
  elevation: 3,
} as const;

export const shadowMd = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.1,
  shadowRadius: 12,
  elevation: 6,
} as const;

export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;
