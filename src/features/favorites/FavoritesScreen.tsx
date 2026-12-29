import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DreamAssets } from '@/core/designSystem/assets';
import {
  EmptyStateView,
  GlassCard,
  LoadingView,
  ScreenBackground,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { formatMediumDate } from '@/core/utilities/dateFormatting';
import { useDreams } from '@/features/dreams/DreamsContext';

export function FavoritesScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { dreams, isLoading, refreshDreams, toggleFavorite } = useDreams();
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const isDemoPreview = dreams.some((dream) => dream.id.startsWith('demo-'));
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshDreams();
    } finally {
      setIsRefreshing(false);
    }
  };

  const favorites = useMemo(() => dreams.filter((d) => d.isFavorite), [dreams]);

  return (
    <ScreenBackground>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={theme.colors.primaryAccent}
            colors={[theme.colors.primaryAccent]}
            progressBackgroundColor={theme.colors.elevatedSurface}
          />
        }
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SpacingTokens.xl },
        ]}
      >
        <View style={styles.bannerWrap}>
          <Image
            source={DreamAssets.lighthouseSea}
            style={styles.banner}
            resizeMode="cover"
          />
          {theme.isDark ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: theme.colors.heroScrimColor },
              ]}
            />
          ) : null}
        </View>

        {isDemoPreview ? (
          <View style={[styles.previewNotice, { backgroundColor: theme.colors.softLavenderSurface }]}>
            <Ionicons name="sparkles-outline" size={14} color={theme.colors.primaryAccent} />
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
              {t('history.previewTag')} · {t('history.previewNotice')}
            </Text>
          </View>
        ) : null}

        {isLoading && dreams.length === 0 ? (
          <LoadingView />
        ) : favorites.length === 0 ? (
          <GlassCard>
            <EmptyStateView
              icon="bookmark-outline"
              title={t('favorites.title')}
              message={t('favorites.emptySubtitle')}
              actionTitle={t('favorites.goToDreams')}
              onActionPress={() => router.push('/history')}
            />
          </GlassCard>
        ) : (
          <View style={styles.list}>
            {favorites.map((dream) => (
              <Pressable
                key={dream.id}
                onPress={() =>
                  router.push({
                    pathname: '/analysis/[dreamId]',
                    params: { dreamId: dream.id },
                  })
                }
                accessibilityRole="button"
                style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
              >
                <GlassCard padding={SpacingTokens.md}>
                  <View style={styles.row}>
                    <View style={styles.meta}>
                      <Text
                        numberOfLines={1}
                        style={[
                          TypographyTokens.headline,
                          { color: theme.colors.primaryText },
                        ]}
                      >
                        {dream.title}
                      </Text>
                      <Text
                        numberOfLines={2}
                        style={[
                          TypographyTokens.subheadline,
                          { color: theme.colors.secondaryText },
                        ]}
                      >
                        {dream.content}
                      </Text>
                      <Text
                        style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}
                      >
                        {formatMediumDate(new Date(dream.createdAt))}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('history.removeFavorite')}
                      onPress={() => void toggleFavorite(dream.id)}
                      hitSlop={8}
                      style={styles.iconBtn}
                    >
                      <Ionicons
                        name="bookmark"
                        size={ComponentMetrics.iconSizeMedium}
                        color={theme.colors.primaryAccent}
                      />
                    </Pressable>
                  </View>
                </GlassCard>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: SpacingTokens.md,
    gap: SpacingTokens.md,
  },
  bannerWrap: {
    borderRadius: RadiusTokens.xl,
    overflow: 'hidden',
  },
  banner: {
    width: '100%',
    height: 190,
  },
  previewNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xs,
    borderRadius: RadiusTokens.pill,
    alignSelf: 'flex-start',
  },
  list: {
    gap: SpacingTokens.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SpacingTokens.sm,
  },
  meta: {
    flex: 1,
    gap: SpacingTokens.xxs + 2,
  },
  iconBtn: {
    padding: SpacingTokens.xxs,
  },
});
