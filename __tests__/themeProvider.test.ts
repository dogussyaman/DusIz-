import { auraLightColors, darkColors } from '@/core/designSystem/colors/colorTokens';
import {
  darkTheme,
  lightTheme,
  resolveTheme,
  resolveThemeMode,
} from '@/core/designSystem/theme/ThemeProvider';

describe('Automatic system theme resolution (T-1)', () => {
  it('resolves light, dark, null, and undefined schemes accurately', () => {
    expect(resolveTheme('light')).toBe(lightTheme);
    expect(resolveTheme('light').isDark).toBe(false);

    expect(resolveTheme('dark')).toBe(darkTheme);
    expect(resolveTheme('dark').isDark).toBe(true);

    expect(resolveTheme(null)).toBe(lightTheme);
    expect(resolveTheme(undefined)).toBe(lightTheme);
  });

  it('defines identical token keys in Light and Dark palettes', () => {
    const lightKeys = Object.keys(auraLightColors).sort();
    const darkKeys = Object.keys(darkColors).sort();
    expect(darkKeys).toEqual(lightKeys);
  });

  it('preserves approved Light and Dark palette values and contrast pairings', () => {
    expect(auraLightColors.primaryBackground).toBe('#F6F4FC');
    expect(auraLightColors.secondaryText).toBe('#645F85');
    expect(auraLightColors.primaryAccent).toBe('#8F7CE8');
    expect(auraLightColors.onAccent).toBe('#171625');
    expect(auraLightColors.subtleBorder).toBe('#E7E2F2');

    expect(darkColors.primaryBackground).toBe('#171625');
    expect(darkColors.secondaryBackground).toBe('#201E32');
    expect(darkColors.elevatedSurface).toBe('#29263D');
    expect(darkColors.primaryText).toBe('#F5F2FF');
    expect(darkColors.secondaryText).toBe('#B5B0C9');
    expect(darkColors.primaryAccent).toBe('#A99AFF');
    expect(darkColors.darkPill).toBe('#393451');
    expect(darkColors.subtleBorder).toBe('#3A3650');

    // Contrast safety checks: light text on dark pill, dark text on bright dark-mode accent
    expect(darkColors.onDarkPill).toBe('#F5F2FF');
    expect(darkColors.onAccent).toBe('#171625');
  });
});


describe('Manual theme preference (T-2)', () => {
  it('uses the selected Light or Dark theme regardless of system appearance', () => {
    expect(resolveThemeMode('light', 'dark')).toBe(lightTheme);
    expect(resolveThemeMode('dark', 'light')).toBe(darkTheme);
  });

  it('follows the device appearance when System is selected', () => {
    expect(resolveThemeMode('system', 'dark')).toBe(darkTheme);
    expect(resolveThemeMode('system', 'light')).toBe(lightTheme);
    expect(resolveThemeMode('system', null)).toBe(lightTheme);
  });
});
