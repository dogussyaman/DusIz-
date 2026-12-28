import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  EmptyStateView,
  GlassCard,
  ScreenBackground,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { DREAM_SYMBOLS } from '@/data/content/dreamSymbols';
import { ExploreEmblem } from '@/features/dreamDictionary/exploreVisuals';

export function SymbolDetailScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ slug?: string }>();
  const symbol = DREAM_SYMBOLS.find((s) => s.slug === params.slug);

  if (!symbol) {
    return (
      <ScreenBackground>
        <View style={styles.center}>
          <GlassCard>
            <EmptyStateView
              icon="sparkles-outline"
              title="Sembol bulunamadı"
              message="Aradığın rüya sembolü bulunamadı."
              actionTitle="Keşfet'e Dön"
              onActionPress={() => router.back()}
            />
          </GlassCard>
        </View>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <ExploreEmblem slug={symbol.slug} kind="symbol" size={64} />
          <View style={[styles.badge, { backgroundColor: theme.colors.softPeachSurface }]}>
            <Ionicons name="sparkles-outline" size={12} color={theme.colors.primaryText} />
            <Text style={[TypographyTokens.badge, { color: theme.colors.primaryText }]}>
              Sembolik Bakış
            </Text>
          </View>
          <Text style={[TypographyTokens.title1, { color: theme.colors.primaryText }]}>
            {symbol.term}
          </Text>
          <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
            {symbol.shortSummary}
          </Text>
        </View>

        <GlassCard padding={SpacingTokens.sm}>
          <View style={styles.warningRow}>
            <Ionicons
              name="information-circle-outline"
              size={ComponentMetrics.iconSizeSmall}
              color={theme.colors.primaryAccent}
            />
            <Text
              style={[
                TypographyTokens.footnote,
                styles.flexText,
                { color: theme.colors.secondaryText },
              ]}
            >
              {symbol.disclaimer}
            </Text>
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.section}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              Yaygın Sembolik Temalar
            </Text>
            <View style={styles.chipRow}>
              {symbol.commonThemes.map((item) => (
                <View
                  key={item}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: theme.colors.elevatedSurface,
                      borderColor: theme.colors.subtleBorder,
                    },
                  ]}
                >
                  <Text style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.section}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              Olası Bağlamlar
            </Text>
            {symbol.possibleContexts.map((ctx, idx) => (
              <Text
                key={idx}
                style={[TypographyTokens.body, { color: theme.colors.primaryText }]}
              >
                • {ctx}
              </Text>
            ))}
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.section}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              Kendine Sorabileceğin Sorular
            </Text>
            {symbol.reflectionQuestions.map((question, idx) => (
              <Text
                key={idx}
                style={[TypographyTokens.subheadline, { color: theme.colors.primaryText }]}
              >
                {idx + 1}. {question}
              </Text>
            ))}
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.section}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              Bilimsel Çerçeve Notu
            </Text>
            <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
              {symbol.scientificNote}
            </Text>
            {symbol.sources.map((src) => (
              <Pressable
                key={src.id}
                onPress={() => void Linking.openURL(src.url)}
                style={styles.sourceRow}
              >
                <View style={styles.flexText}>
                  <Text
                    style={[
                      TypographyTokens.caption,
                      { color: theme.colors.primaryAccent },
                    ]}
                  >
                    {src.title}
                  </Text>
                  <Text style={[TypographyTokens.badge, { color: theme.colors.mutedText }]}>
                    {src.organization}
                  </Text>
                </View>
                <Ionicons
                  name="open-outline"
                  size={ComponentMetrics.iconSizeSmall}
                  color={theme.colors.mutedText}
                />
              </Pressable>
            ))}
            <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
              Son doğrulama tarihi: {symbol.lastReviewedAt}
            </Text>
          </View>
        </GlassCard>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: SpacingTokens.md,
    gap: SpacingTokens.md,
    paddingBottom: SpacingTokens.xxl,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: SpacingTokens.md,
  },
  header: {
    gap: SpacingTokens.xs,
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xxs,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: 3,
    borderRadius: RadiusTokens.pill,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SpacingTokens.xs,
  },
  flexText: {
    flex: 1,
  },
  section: {
    gap: SpacingTokens.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SpacingTokens.xs,
  },
  chip: {
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xxs + 2,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
});
