import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { GlassCard, SectionHeader } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { PrototypeBadge } from './PrototypeBadge';

const WEEK_DAYS = [
  { key: 'mon', active: true },
  { key: 'tue', active: true },
  { key: 'wed', active: false },
  { key: 'thu', active: true },
  { key: 'fri', active: true },
  { key: 'sat', active: true },
  { key: 'sun', active: true },
] as const;

export function HomePrototypeSections(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [reminderEnabled, setReminderEnabled] = useState(true);

  return (
    <View style={styles.wrapper}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerGrow}>
          <SectionHeader title={t('prototype.home.sectionTitle')} />
        </View>
        <PrototypeBadge />
      </View>

      {/* Haftalık Rüya Ritmi & Seri */}
      <GlassCard padding={SpacingTokens.md}>
        <View style={styles.cardBody}>
          <View style={styles.topRow}>
            <View style={styles.titleBlock}>
              <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                {t('prototype.home.streakTitle')}
              </Text>
              <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                {t('prototype.home.streakSubtitle')}
              </Text>
            </View>
            <View
              style={[
                styles.streakPill,
                { backgroundColor: theme.colors.softLavenderSurface },
              ]}
            >
              <Ionicons name="flame-outline" size={14} color={theme.colors.primaryAccent} />
              <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
                {t('prototype.home.streakCount')}
              </Text>
            </View>
          </View>

          <View style={styles.daysRow}>
            {WEEK_DAYS.map((day) => (
              <View key={day.key} style={styles.dayItem}>
                <View
                  style={[
                    styles.dayDot,
                    {
                      backgroundColor: day.active
                        ? theme.colors.primaryAccent
                        : theme.colors.subtleBorder,
                    },
                  ]}
                >
                  {day.active ? (
                    <Ionicons name="moon" size={11} color={theme.colors.onAccent} />
                  ) : null}
                </View>
                <Text style={[TypographyTokens.badge, { color: theme.colors.mutedText }]}>
                  {t(`prototype.days.${day.key}`)}
                </Text>
              </View>
            ))}
          </View>

          <View
            style={[
              styles.reminderRow,
              { borderColor: theme.colors.subtleBorder },
            ]}
          >
            <View style={styles.reminderText}>
              <Ionicons
                name="notifications-outline"
                size={ComponentMetrics.iconSizeSmall}
                color={theme.colors.primaryAccent}
              />
              <View style={styles.titleBlock}>
                <Text style={[TypographyTokens.subheadline, { color: theme.colors.primaryText }]}>
                  {t('prototype.home.reminderLabel')}
                </Text>
                <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                  {reminderEnabled
                    ? t('prototype.home.reminderOn')
                    : t('prototype.home.reminderOff')}
                </Text>
              </View>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              trackColor={{
                false: theme.colors.subtleBorder,
                true: theme.colors.primaryAccent,
              }}
            />
          </View>
        </View>
      </GlassCard>

      {/* Günün Sembolü */}
      <Pressable
        onPress={() => router.push('/explore')}
        accessibilityRole="button"
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
      >
        <GlassCard padding={SpacingTokens.md}>
          <View style={styles.cardBody}>
            <View style={styles.topRow}>
              <View style={styles.symbolHeader}>
                <View
                  style={[
                    styles.symbolIconCircle,
                    { backgroundColor: theme.colors.softLavenderSurface },
                  ]}
                >
                  <Ionicons
                    name="water-outline"
                    size={ComponentMetrics.iconSizeMedium}
                    color={theme.colors.primaryAccent}
                  />
                </View>
                <View style={styles.titleBlock}>
                  <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
                    {t('prototype.home.dailySymbolEyebrow')}
                  </Text>
                  <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                    {t('prototype.home.dailySymbolTitle')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={ComponentMetrics.iconSizeSmall}
                color={theme.colors.mutedText}
              />
            </View>
            <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
              {t('prototype.home.dailySymbolBody')}
            </Text>
            <View style={styles.chipRow}>
              <View
                style={[
                  styles.infoChip,
                  {
                    backgroundColor: theme.colors.elevatedSurface,
                    borderColor: theme.colors.subtleBorder,
                  },
                ]}
              >
                <Ionicons name="volume-medium-outline" size={13} color={theme.colors.primaryAccent} />
                <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                  {t('prototype.home.audioReadyChip')}
                </Text>
              </View>
              <View
                style={[
                  styles.infoChip,
                  {
                    backgroundColor: theme.colors.elevatedSurface,
                    borderColor: theme.colors.subtleBorder,
                  },
                ]}
              >
                <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
                  {t('prototype.home.openInExplore')}
                </Text>
              </View>
            </View>
          </View>
        </GlassCard>
      </Pressable>

      {/* Haftalık Yapay Zekâ Özeti */}
      <Pressable
        onPress={() =>
          router.push({ pathname: '/analysis/[dreamId]', params: { dreamId: 'preview' } })
        }
        accessibilityRole="button"
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
      >
        <GlassCard padding={SpacingTokens.md}>
          <View style={styles.cardBody}>
            <View style={styles.topRow}>
              <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                {t('prototype.home.weeklySummaryTitle')}
              </Text>
              <Ionicons
                name="sparkles-outline"
                size={ComponentMetrics.iconSizeSmall}
                color={theme.colors.primaryAccent}
              />
            </View>
            <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
              {t('prototype.home.weeklySummaryBody')}
            </Text>
            <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
              {t('prototype.home.weeklySummaryAction')}
            </Text>
          </View>
        </GlassCard>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: SpacingTokens.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  headerGrow: {
    flex: 1,
  },
  cardBody: {
    gap: SpacingTokens.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: 5,
    borderRadius: RadiusTokens.pill,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SpacingTokens.xs,
  },
  dayItem: {
    alignItems: 'center',
    gap: 6,
  },
  dayDot: {
    width: 28,
    height: 28,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
    paddingTop: SpacingTokens.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  reminderText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  symbolHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  symbolIconCircle: {
    width: 40,
    height: 40,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SpacingTokens.xs,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: 5,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
});
