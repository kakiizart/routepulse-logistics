import { StyleSheet, Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { FONTS } from './tokens';

function interFromWeight(w: TextStyle['fontWeight']): string {
  if (w === '700' || w === 'bold') return FONTS.bold;
  if (w === '600') return FONTS.semibold;
  if (w === '500') return FONTS.medium;
  return FONTS.regular;
}

export function Text({ style, ...props }: TextProps) {
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  const fontFamily = flat.fontFamily ?? interFromWeight(flat.fontWeight);
  return <RNText style={[style, { fontFamily }]} {...props} />;
}
