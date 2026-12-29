import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { PrototypeBadge } from './PrototypeBadge';

const SAMPLE_SYMBOLS = [
  { key: 'water', count: 4 },
  { key: 'sky', count: 3 },
  { key: 'house', count: 2 },
  { key: 'birds', count: 2 },
] as const;

const SAMPLE_RHYTHM = [
  { day: 'mon', height: 0.65, tone: 'success' as const },
  { day: 'tue', height: 0.45, tone: 'gold' as const },
  { day: 'wed', height: 0.25, tone: 'primary' as const },
  { day: 'thu', height: 0.85, tone: 'success' as const },
  { day: 'fri', height: 0.55, tone: 'gold' as const },
  { day: 'sat', height: 0.9, tone: 'primary' as const },
  { day: 'sun', height: 0.72, tone: 'success' as const },
];

export function HistoryPrototypeInsights(): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <GlassCard padding={SpacingTokens.md}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.titleBlock}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              {t('prototype.history.title')}
            </Text>
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
              {t('prototype.history.subtitle')}
            </Text>
          </View>
          <PrototypeBadge />
        </View>

        <View style={styles.block}>
          <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
            {t('prototype.history.recurringLabel')}
          </Text>
          <View style={styles.chips}>
            {SAMPLE_SYMBOLS.map((sym) => (
              <View
                key={sym.key}
                style={[
                  styles.chip,
                  {
                    backgroundColor: theme.colors.elevatedSurface,
                    borderColor: theme.colors.subtleBorder,
                  },
                ]}
              >
                <Ionicons name="sparkles-outline" size={12} color={theme.colors.primaryAccent} />
                <Text style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}>
                  {t(`prototype.history.symbols.${sym.key}`)}
                </Text>
                <Text style={[TypographyTokens.badge, { color: theme.colors.primaryAccent }]}>
                  ×{sym.count}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.block}>
          <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
            {t('prototype.history.rhythmLabel')}
          </Text>
          <View style={styles.chart}>
            {SAMPLE_RHYTHM.map((item) => {
              const barColor =
                item.tone === 'success'
                  ? theme.colors.success
                  : item.tone === 'gold'
                    ? theme.colors.goldAccent
                    : theme.colors.primaryAccent;
              return (
                <View key={item.day} style={styles.barColumn}>
                  <View
                    style={[
                      styles.barTrack,
                      { backgroundColor: theme.colors.subtleBorder },
                    ]}
                  >
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.round(item.height * 100)}%`,
                          backgroundColor: barColor,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[TypographyTokens.badge, { color: theme.colors.mutedText }]}>
                    {t(`prototype.days.${item.day}`)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
          {t('prototype.history.note')}
        </Text>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SpacingTokens.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  block: {
    gap: SpacingTokens.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SpacingTokens.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: 5,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: SpacingTokens.xs,
    gap: SpacingTokens.xs,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barTrack: {
    width: '100%',
    maxWidth: 24,
    height: 64,
    borderRadius: RadiusTokens.pill,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: RadiusTokens.pill,
  },
});
