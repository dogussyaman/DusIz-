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
import { SLEEP_SCIENCE_ARTICLES } from '@/data/content/sleepScienceArticles';
import { ExploreEmblem } from '@/features/dreamDictionary/exploreVisuals';

export function ArticleDetailScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ slug?: string }>();
  const article = SLEEP_SCIENCE_ARTICLES.find((a) => a.slug === params.slug);

  if (!article) {
    return (
      <ScreenBackground>
        <View style={styles.center}>
          <GlassCard>
            <EmptyStateView
              icon="document-text-outline"
              title="İçerik bulunamadı"
              message="Aradığın uyku bilimi yazısı bulunamadı."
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
          <ExploreEmblem slug={article.slug} kind="science" size={64} />
          <View
            style={[styles.badge, { backgroundColor: theme.colors.elevatedSurface }]}
          >
            <Ionicons name="moon-outline" size={12} color={theme.colors.primaryAccent} />
            <Text style={[TypographyTokens.badge, { color: theme.colors.primaryAccent }]}>
              Uyku Bilimi
            </Text>
          </View>
          <Text style={[TypographyTokens.title1, { color: theme.colors.primaryText }]}>
            {article.title}
          </Text>
          <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
            {article.summary}
          </Text>
        </View>

        <GlassCard>
          <View style={styles.section}>
            {article.bodyParagraphs.map((paragraph, index) => (
              <Text
                key={index}
                style={[TypographyTokens.body, { color: theme.colors.primaryText }]}
              >
                {paragraph}
              </Text>
            ))}
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.section}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              Öne Çıkan Noktalar
            </Text>
            {article.keyTakeaways.map((point, index) => (
              <View key={index} style={styles.bulletRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={theme.colors.primaryAccent}
                />
                <Text
                  style={[
                    TypographyTokens.subheadline,
                    styles.bulletText,
                    { color: theme.colors.primaryText },
                  ]}
                >
                  {point}
                </Text>
              </View>
            ))}
          </View>
        </GlassCard>

        <GlassCard>
          <View style={styles.section}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              Kaynaklar
            </Text>
            {article.sources.map((src) => (
              <Pressable
                key={src.id}
                onPress={() => void Linking.openURL(src.url)}
                style={styles.sourceRow}
              >
                <View style={styles.sourceMeta}>
                  <Text
                    style={[
                      TypographyTokens.subheadline,
                      { color: theme.colors.primaryAccent },
                    ]}
                  >
                    {src.title}
                  </Text>
                  <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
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
              Son doğrulama tarihi: {article.lastReviewedAt}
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
  section: {
    gap: SpacingTokens.sm,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SpacingTokens.xs,
  },
  bulletText: {
    flex: 1,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  sourceMeta: {
    flex: 1,
    gap: 2,
  },
});
