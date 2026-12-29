import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { GlassCard } from '@/core/designSystem/components';
import { ComponentMetrics, RadiusTokens, SpacingTokens } from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';

const STORAGE_KEY = 'dreamguide.personal-zodiac.v1';
const SIGNS = [
  { key: 'aries', symbol: '♈' }, { key: 'taurus', symbol: '♉' },
  { key: 'gemini', symbol: '♊' }, { key: 'cancer', symbol: '♋' },
  { key: 'leo', symbol: '♌' }, { key: 'virgo', symbol: '♍' },
  { key: 'libra', symbol: '♎' }, { key: 'scorpio', symbol: '♏' },
  { key: 'sagittarius', symbol: '♐' }, { key: 'capricorn', symbol: '♑' },
  { key: 'aquarius', symbol: '♒' }, { key: 'pisces', symbol: '♓' },
] as const;

type ZodiacKey = (typeof SIGNS)[number]['key'];

export function PersonalDreamProfileCard(): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const [selected, setSelected] = useState<ZodiacKey | null>(null);
  const [isChoosing, setIsChoosing] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    void SecureStore.getItemAsync(STORAGE_KEY).then((value) => {
      if (!active) return;
      if (SIGNS.some((sign) => sign.key === value)) setSelected(value as ZodiacKey);
      setIsReady(true);
    }).catch(() => setIsReady(true));
    return () => { active = false; };
  }, []);

  const chooseSign = async (key: ZodiacKey) => {
    setSelected(key);
    setIsChoosing(false);
    try {
      await SecureStore.setItemAsync(STORAGE_KEY, key);
    } catch {
      // The selected sign remains available for the current session.
    }
  };

  const sign = SIGNS.find((item) => item.key === selected);

  return (
    <GlassCard padding={SpacingTokens.md}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={[styles.iconWrap, { backgroundColor: theme.colors.softLavenderSurface }]}>
            <Ionicons name="moon-stars-outline" size={ComponentMetrics.iconSizeMedium} color={theme.colors.primaryAccent} />
          </View>
          <View style={styles.headerText}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>{t('profile.personalDreamProfile')}</Text>
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>{t('profile.personalDreamProfileSubtitle')}</Text>
          </View>
        </View>

        {sign && !isChoosing ? (
          <View style={[styles.selectedCard, { backgroundColor: theme.colors.elevatedSurface, borderColor: theme.colors.subtleBorder }]}>
            <Text style={[styles.zodiacGlyph, { color: theme.colors.primaryAccent }]}>{sign.symbol}</Text>
            <View style={styles.selectedText}>
              <Text style={[TypographyTokens.title3, { color: theme.colors.primaryText }]}>{t('profile.zodiacSigns.' + sign.key)}</Text>
              <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>{t('profile.zodiacSelectedHint')}</Text>
            </View>
            <Pressable onPress={() => setIsChoosing(true)} accessibilityRole="button" accessibilityLabel={t('profile.changeZodiac')}>
              <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>{t('profile.changeZodiac')}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.signGrid}>
            {SIGNS.map((item) => {
              const active = selected === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => void chooseSign(item.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.signItem,
                    {
                      backgroundColor: active ? theme.colors.softLavenderSurface : theme.colors.elevatedSurface,
                      borderColor: active ? theme.colors.primaryAccent : theme.colors.subtleBorder,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.signGlyph, { color: theme.colors.primaryAccent }]}>{item.symbol}</Text>
                  <Text numberOfLines={1} style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}>{t('profile.zodiacSigns.' + item.key)}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {!selected && isReady ? (
          <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>{t('profile.zodiacNotSelected')}</Text>
        ) : null}
        <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>{t('profile.zodiacDisclaimer')}</Text>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: { gap: SpacingTokens.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: SpacingTokens.sm },
  iconWrap: { width: 42, height: 42, borderRadius: RadiusTokens.md, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, gap: 2 },
  selectedCard: { borderWidth: ComponentMetrics.borderWidth, borderRadius: RadiusTokens.lg, padding: SpacingTokens.md, flexDirection: 'row', alignItems: 'center', gap: SpacingTokens.sm },
  zodiacGlyph: { fontSize: 38, lineHeight: 46 },
  selectedText: { flex: 1, gap: 2 },
  signGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SpacingTokens.xs },
  signItem: { width: '31.5%', minHeight: 70, borderWidth: ComponentMetrics.borderWidth, borderRadius: RadiusTokens.md, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: SpacingTokens.xs },
  signGlyph: { fontSize: 25, lineHeight: 29 },
});
