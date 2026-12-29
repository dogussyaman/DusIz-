import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { GlassCard } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { PrototypeBadge } from './PrototypeBadge';

function UsageBar({
  label,
  valueLabel,
  ratio,
  color,
}: {
  label: string;
  valueLabel: string;
  ratio: number;
  color: string;
}): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={styles.usageItem}>
      <View style={styles.usageHeader}>
        <Text style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}>
          {label}
        </Text>
        <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
          {valueLabel}
        </Text>
      </View>
      <View style={[styles.usageTrack, { backgroundColor: theme.colors.subtleBorder }]}>
        <View
          style={[
            styles.usageFill,
            {
              width: `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`,
              backgroundColor: color,
            },
          ]}
        />
      </View>
    </View>
  );
}

export function ProfilePrototypeCard(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [morningReminder, setMorningReminder] = useState(true);

  return (
    <GlassCard padding={SpacingTokens.md}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
            {t('prototype.profile.title')}
          </Text>
          <PrototypeBadge />
        </View>

        <View style={styles.usageList}>
          <UsageBar
            label={t('prototype.profile.analysisQuota')}
            valueLabel="3 / 5"
            ratio={0.6}
            color={theme.colors.primaryAccent}
          />
          <UsageBar
            label={t('prototype.profile.ttsQuota')}
            valueLabel="1.240 / 10.000"
            ratio={0.124}
            color={theme.colors.success}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: theme.colors.subtleBorder }]} />

        <View style={styles.reminderRow}>
          <View style={styles.reminderText}>
            <Ionicons
              name="alarm-outline"
              size={ComponentMetrics.iconSizeSmall}
              color={theme.colors.primaryAccent}
            />
            <Text style={[TypographyTokens.subheadline, { color: theme.colors.primaryText }]}>
              {t('prototype.profile.morningReminder')}
            </Text>
          </View>
          <Switch
            value={morningReminder}
            onValueChange={setMorningReminder}
            trackColor={{
              false: theme.colors.subtleBorder,
              true: theme.colors.primaryAccent,
            }}
          />
        </View>

        <View style={styles.quickLinks}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/analysis/[dreamId]', params: { dreamId: 'preview' } })
            }
            accessibilityRole="button"
            style={[
              styles.linkChip,
              {
                backgroundColor: theme.colors.elevatedSurface,
                borderColor: theme.colors.subtleBorder,
              },
            ]}
          >
            <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
              {t('prototype.profile.openAnalysisPreview')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/orb-preview', params: { mode: 'listening' } })
            }
            accessibilityRole="button"
            style={[
              styles.linkChip,
              {
                backgroundColor: theme.colors.elevatedSurface,
                borderColor: theme.colors.subtleBorder,
              },
            ]}
          >
            <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
              {t('prototype.profile.openOrbPreview')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/onboarding')}
            accessibilityRole="button"
            style={[
              styles.linkChip,
              {
                backgroundColor: theme.colors.elevatedSurface,
                borderColor: theme.colors.subtleBorder,
              },
            ]}
          >
            <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
              {t('prototype.profile.openOnboarding')}
            </Text>
          </Pressable>
        </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  usageList: {
    gap: SpacingTokens.sm,
  },
  usageItem: {
    gap: 5,
  },
  usageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  usageTrack: {
    height: 7,
    borderRadius: RadiusTokens.pill,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    borderRadius: RadiusTokens.pill,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  reminderText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  quickLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SpacingTokens.xs,
  },
  linkChip: {
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: 6,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
});
