import { useColorScheme } from 'react-native';
import { DARK_THEME, LIGHT_THEME, AppThemeColors } from '@/theme/tokens';
import { usePreferencesStore } from '@/stores/usePreferencesStore';

export function useAppTheme(): {
  isDark: boolean;
  colors: AppThemeColors;
  scheme: 'light' | 'dark';
} {
  const systemScheme = useColorScheme();
  const themeMode = usePreferencesStore((state) => state.themeMode);

  const resolvedScheme: 'light' | 'dark' =
    themeMode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : themeMode;

  const isDark = resolvedScheme === 'dark';

  return {
    isDark,
    scheme: resolvedScheme,
    colors: isDark ? DARK_THEME : LIGHT_THEME,
  };
}
