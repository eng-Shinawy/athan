import { I18nManager } from 'react-native';

export const light = { bg: '#f4f1ea', card: '#ffffff', text: '#1c2621', muted: '#6b756f', accent: '#146c43', onAccent: '#ffffff', line: '#e6e1d6', soft: '#e5f1ea' };
export const dark: Theme = { bg: '#0f1613', card: '#18221d', text: '#eef3f0', muted: '#9aaba2', accent: '#2fa36b', onAccent: '#06140d', line: '#26332c', soft: '#1f3329' };
export type Theme = typeof light;

// React Native بيعكس اليمين والشمال لو لغة الموبايل عربي
export const row = I18nManager.isRTL ? ('row' as const) : ('row-reverse' as const);
export const right = I18nManager.isRTL ? ('left' as const) : ('right' as const);
