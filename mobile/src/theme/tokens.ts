export const BRAND_COLORS = {
  emerald50: '#ECFDF5',
  emerald100: '#D1FAE5',
  emerald200: '#A7F3D0',
  emerald300: '#6EE7B7',
  emerald400: '#34D399',
  emerald500: '#10B981',
  emerald600: '#059669',
  emerald700: '#047857',
  emerald800: '#065F46',
  emerald900: '#064E3B',
} as const;

export const CHART_PALETTE = [
  '#10B981', // Emerald
  '#0EA5E9', // Sky
  '#F59E0B', // Amber
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#6366F1', // Indigo
] as const;

export interface AppThemeColors {
  background: string;
  card: string;
  cardElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
  tabBar: string;
  tabBorder: string;
  inputBg: string;
}

export const LIGHT_THEME: AppThemeColors = {
  background: '#F4F7F6',
  card: '#FFFFFF',
  cardElevated: '#F8FAFC',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  accent: '#10B981',
  accentDark: '#047857',
  accentSoft: '#ECFDF5',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  info: '#0EA5E9',
  tabBar: '#FFFFFF',
  tabBorder: '#E2E8F0',
  inputBg: '#F1F5F9',
};

export const DARK_THEME: AppThemeColors = {
  background: '#091116',
  card: '#111C23',
  cardElevated: '#182731',
  border: '#223542',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  accent: '#34D399',
  accentDark: '#10B981',
  accentSoft: '#064E3B',
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  info: '#38BDF8',
  tabBar: '#0D171D',
  tabBorder: '#1E2F3A',
  inputBg: '#17252E',
};
