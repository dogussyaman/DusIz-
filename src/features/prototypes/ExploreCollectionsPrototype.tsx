import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { PrototypeBadge } from './PrototypeBadge';

const COLLECTIONS = [
  { key: 'lucid', icon: 'planet-outline' as const, count: 6 },
  { key: 'nightmares', icon: 'cloud-outline' as const, count: 5 },
  { key: 'sleepHygiene', icon: 'bed-outline' as const, count: 4 },
] as const;

type CollectionKey = (typeof COLLECTIONS)[number]['key'];

export function ExploreCollectionsPrototype(): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const [selected, setSelected] = useState<CollectionKey | null>(null);

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
          {t('prototype.explore.title')}
        </Text>
        <PrototypeBadge />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carousel}
      >
        {COLLECTIONS.map((col) => {
          const isActive = selected === col.key;
          return (
            <Pressable
              key={col.key}
              onPress={() => setSelected(isActive ? null : col.key)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.cardSlot,
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <GlassCard
                padding={SpacingTokens.md}
                style={
                  isActive
                    ? { borderWidth: 1.5, borderColor: theme.colors.primaryAccent }
                    : undefined
                }
              >
                <View style={styles.cardInner}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: theme.colors.softLavenderSurface },
                    ]}
                  >
                    <Ionicons
                      name={col.icon}
                      size={ComponentMetrics.iconSizeMedium}
                      color={theme.colors.primaryAccent}
                    />
                  </View>
                  <Text style={[TypographyTokens.subheadline, styles.cardTitle, { color: theme.colors.primaryText }]}>
                    {t(`prototype.explore.collections.${col.key}.title`)}
                  </Text>
                  <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                    {t('prototype.explore.itemCount', { count: col.count })}
                  </Text>
                </View>
              </GlassCard>
            </Pressable>
          );
        })}
      </ScrollView>

      {selected ? (
        <GlassCard padding={SpacingTokens.md}>
          <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
            {t(`prototype.explore.collections.${selected}.preview`)}
          </Text>
        </GlassCard>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: SpacingTokens.sm,
    marginTop: SpacingTokens.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  carousel: {
    gap: SpacingTokens.sm,
    paddingRight: SpacingTokens.md,
  },
  cardSlot: {
    width: 196,
  },
  cardInner: {
    gap: SpacingTokens.xs,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontWeight: '600',
  },
});
