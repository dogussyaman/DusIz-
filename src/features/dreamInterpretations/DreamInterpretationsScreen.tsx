import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  EmptyStateView,
  ErrorStateView,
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
import { useDependencies } from '@/di/DependencyProvider';
import type { DreamInterpretationSummary } from '@/domain/models/dreamInterpretation';

const PAGE_SIZE = 20;
const SUGGESTIONS = ['yılan', 'uçmak', 'düşmek', 'deniz'];
type SearchState = {
  query: string;
  items: DreamInterpretationSummary[];
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: boolean;
};

export function DreamInterpretationsScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { dreamInterpretationRepository, isSupabaseReady } = useDependencies();
  const requestVersion = useRef(0);
  const [query, setQuery] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [searchState, setSearchState] = useState<SearchState>({
    query: '',
    items: [],
    hasMore: false,
    isLoading: false,
    isLoadingMore: false,
    error: false,
  });
  const normalizedQuery = query.trim();
  const activeSearch = searchState.query === normalizedQuery ? searchState : undefined;
  const items = activeSearch?.items ?? [];
  const hasMore = activeSearch?.hasMore ?? false;
  const isLoadingMore = activeSearch?.isLoadingMore ?? false;
  const isLoading =
    isSupabaseReady &&
    normalizedQuery.length >= 2 &&
    (!activeSearch || activeSearch.isLoading);
  const error = activeSearch?.error ?? false;

  useEffect(() => {
    const version = ++requestVersion.current;
    if (!isSupabaseReady || normalizedQuery.length < 2) {
      return () => {
        requestVersion.current += 1;
      };
    }

    const timeout = setTimeout(() => {
      if (requestVersion.current !== version) return;
      setSearchState({
        query: normalizedQuery,
        items: [],
        hasMore: false,
        isLoading: true,
        isLoadingMore: false,
        error: false,
      });
      void dreamInterpretationRepository
        .search(normalizedQuery, 0, PAGE_SIZE)
        .then((page) => {
          if (requestVersion.current !== version) return;
          setSearchState({
            query: normalizedQuery,
            items: page.items,
            hasMore: page.hasMore,
            isLoading: false,
            isLoadingMore: false,
            error: false,
          });
        })
        .catch(() => {
          if (requestVersion.current !== version) return;
          setSearchState({
            query: normalizedQuery,
            items: [],
            hasMore: false,
            isLoading: false,
            isLoadingMore: false,
            error: true,
          });
        });
    }, 250);

    return () => {
      clearTimeout(timeout);
      if (requestVersion.current === version) requestVersion.current += 1;
    };
  }, [dreamInterpretationRepository, isSupabaseReady, normalizedQuery, retryCount]);

  const loadMore = async () => {
    const version = requestVersion.current;
    if (!hasMore || isLoadingMore || normalizedQuery.length < 2) return;

    setSearchState((previous) =>
      previous.query === normalizedQuery
        ? { ...previous, isLoadingMore: true, error: false }
        : previous,
    );
    try {
      const page = await dreamInterpretationRepository.search(
        normalizedQuery,
        items.length,
        PAGE_SIZE,
      );
      if (requestVersion.current !== version) return;
      setSearchState((previous) =>
        previous.query === normalizedQuery
          ? {
              ...previous,
              items: [...previous.items, ...page.items],
              hasMore: page.hasMore,
              isLoadingMore: false,
            }
          : previous,
      );
    } catch {
      if (requestVersion.current === version) {
        setSearchState((previous) =>
          previous.query === normalizedQuery
            ? { ...previous, isLoadingMore: false, error: true }
            : previous,
        );
      }
    }
  };

  const searchBar = (
    <View
      style={[
        styles.searchBox,
        {
          borderColor: theme.colors.glassBorder,
          shadowColor: theme.colors.shadowColor,
        },
      ]}
    >
      <BlurView
        intensity={theme.isDark ? 34 : 42}
        tint={theme.isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.isDark
              ? 'rgba(32, 30, 50, 0.56)'
              : 'rgba(255, 255, 255, 0.62)',
          },
        ]}
      />
      <Ionicons
        name="search-outline"
        size={ComponentMetrics.iconSizeSmall}
        color={theme.colors.secondaryText}
      />
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('interpretations.searchPlaceholder')}
        placeholderTextColor={theme.colors.mutedText}
        returnKeyType="search"
        autoCapitalize="none"
        editable={isSupabaseReady}
        maxLength={100}
        style={[
          TypographyTokens.subheadline,
          styles.searchInput,
          { color: theme.colors.primaryText },
        ]}
      />
      {query.length > 0 ? (
        <Pressable
          onPress={() => setQuery('')}
          accessibilityRole="button"
          accessibilityLabel={t('interpretations.clearSearch')}
          hitSlop={8}
        >
          <Ionicons
            name="close-circle"
            size={ComponentMetrics.iconSizeSmall}
            color={theme.colors.mutedText}
          />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <ScreenBackground>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SpacingTokens.xl },
        ]}
      >
        <View style={styles.intro}>
          <Text style={[TypographyTokens.title2, { color: theme.colors.primaryText }]}>
            {t('interpretations.title')}
          </Text>
          <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
            {t('interpretations.subtitle')}
          </Text>
        </View>

        {searchBar}

        {!isSupabaseReady ? (
          <GlassCard>
            <EmptyStateView
              icon="cloud-offline-outline"
              title={t('interpretations.unavailableTitle')}
              message={t('interpretations.unavailableMessage')}
            />
          </GlassCard>
        ) : normalizedQuery.length < 2 ? (
          <GlassCard>
            <View style={styles.prompt}>
              <Ionicons
                name="sparkles-outline"
                size={ComponentMetrics.iconSizeMedium}
                color={theme.colors.primaryAccent}
              />
              <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                {t('interpretations.promptTitle')}
              </Text>
              <Text style={[TypographyTokens.footnote, { color: theme.colors.secondaryText }]}>
                {t('interpretations.promptMessage')}
              </Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map((suggestion) => (
                  <Pressable
                    key={suggestion}
                    onPress={() => setQuery(suggestion)}
                    accessibilityRole="button"
                    style={[
                      styles.suggestion,
                      { borderColor: theme.colors.glassBorder },
                    ]}
                  >
                    <Text
                      style={[
                        TypographyTokens.footnote,
                        { color: theme.colors.primaryAccent },
                      ]}
                    >
                      {suggestion}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </GlassCard>
        ) : isLoading ? (
          <GlassCard>
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={theme.colors.primaryAccent} />
              <Text style={[TypographyTokens.footnote, { color: theme.colors.secondaryText }]}>
                {t('interpretations.searching')}
              </Text>
            </View>
          </GlassCard>
        ) : error ? (
          <GlassCard>
            <ErrorStateView
              title={t('interpretations.errorTitle')}
              message={t('interpretations.errorMessage')}
              retryTitle={t('common.retry')}
              onRetry={() => setRetryCount((count) => count + 1)}
            />
          </GlassCard>
        ) : items.length === 0 ? (
          <GlassCard>
            <EmptyStateView
              icon="search-outline"
              title={t('interpretations.noResultsTitle')}
              message={t('interpretations.noResultsMessage')}
            />
          </GlassCard>
        ) : (
          <>
            <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
              {t('interpretations.resultCount', { count: items.length })}
            </Text>
            <View style={styles.results}>
              {items.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() =>
                    router.push({
                      pathname: '/explore/interpretations/[id]',
                      params: { id: item.id },
                    })
                  }
                  accessibilityRole="button"
                  style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
                >
                  <GlassCard padding={SpacingTokens.md}>
                    <View style={styles.resultRow}>
                      <View style={styles.resultCopy}>
                        {item.isCrossReference ? (
                          <Text
                            style={[
                              TypographyTokens.badge,
                              { color: theme.colors.primaryAccent },
                            ]}
                          >
                            {t('interpretations.crossReference')}
                          </Text>
                        ) : null}
                        <Text
                          style={[
                            TypographyTokens.headline,
                            { color: theme.colors.primaryText },
                          ]}
                        >
                          {item.question}
                        </Text>
                        <Text
                          style={[
                            TypographyTokens.footnote,
                            { color: theme.colors.secondaryText },
                          ]}
                        >
                          {t('interpretations.openEntry')}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={ComponentMetrics.iconSizeSmall}
                        color={theme.colors.mutedText}
                      />
                    </View>
                  </GlassCard>
                </Pressable>
              ))}
            </View>
            {hasMore ? (
              <Pressable
                onPress={() => void loadMore()}
                disabled={isLoadingMore}
                accessibilityRole="button"
                style={[
                  styles.loadMore,
                  { borderColor: theme.colors.glassBorder },
                ]}
              >
                {isLoadingMore ? (
                  <ActivityIndicator size="small" color={theme.colors.primaryAccent} />
                ) : (
                  <Text
                    style={[
                      TypographyTokens.subheadline,
                      { color: theme.colors.primaryAccent },
                    ]}
                  >
                    {t('interpretations.loadMore')}
                  </Text>
                )}
              </Pressable>
            ) : null}
          </>
        )}

        <Text
          style={[
            TypographyTokens.caption,
            styles.disclaimer,
            { color: theme.colors.mutedText },
          ]}
        >
          {t('interpretations.disclaimer')}
        </Text>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: SpacingTokens.md,
    gap: SpacingTokens.md,
  },
  intro: {
    gap: SpacingTokens.xs,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    minHeight: ComponentMetrics.textFieldMinHeight,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    paddingHorizontal: SpacingTokens.md,
    overflow: 'hidden',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SpacingTokens.xs,
  },
  prompt: {
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SpacingTokens.xs,
    paddingTop: SpacingTokens.xs,
  },
  suggestion: {
    borderWidth: ComponentMetrics.borderWidth,
    borderRadius: RadiusTokens.pill,
    paddingHorizontal: SpacingTokens.md,
    paddingVertical: SpacingTokens.xs,
  },
  loading: {
    minHeight: 140,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SpacingTokens.md,
  },
  results: {
    gap: SpacingTokens.sm,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  resultCopy: {
    flex: 1,
    gap: SpacingTokens.xs,
  },
  loadMore: {
    minHeight: ComponentMetrics.textFieldMinHeight,
    borderWidth: ComponentMetrics.borderWidth,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimer: {
    textAlign: 'center',
    paddingHorizontal: SpacingTokens.sm,
  },
});
