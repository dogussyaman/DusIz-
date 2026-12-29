import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppConstants } from '@/core/constants/appConstants';
import {
  AvatarView,
  CustomCard,
  ScreenBackground,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  OpacityTokens,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { useDependencies } from '@/di/DependencyProvider';
import { useAuth } from '@/features/authentication/AuthContext';
import { useDreams } from '@/features/dreams/DreamsContext';
import { ProfilePrototypeCard } from '@/features/prototypes/ProfilePrototypeCard';
import { PersonalDreamProfileCard } from './PersonalDreamProfileCard';

interface MenuRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  trailingValue?: string;
  onPress: () => void;
}

function ProfileMenuRow({
  icon,
  title,
  trailingValue,
  onPress,
}: MenuRowProps): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.menuRow, { opacity: pressed ? 0.65 : 1 }]}
    >
      <Ionicons
        name={icon}
        size={ComponentMetrics.iconSizeMedium}
        color={theme.colors.secondaryText}
        style={styles.menuIcon}
      />
      <Text
        numberOfLines={1}
        style={[
          TypographyTokens.callout,
          styles.menuTitle,
          { color: theme.colors.primaryText },
        ]}
      >
        {title}
      </Text>
      {trailingValue ? (
        <Text style={[TypographyTokens.subheadline, { color: theme.colors.mutedText }]}>
          {trailingValue}
        </Text>
      ) : null}
      <Ionicons
        name="chevron-forward"
        size={ComponentMetrics.iconSizeSmall}
        color={theme.colors.mutedText}
      />
    </Pressable>
  );
}

function RowDivider(): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.rowDivider,
        {
          backgroundColor: theme.colors.subtleBorder,
          opacity: OpacityTokens.divider,
        },
      ]}
    />
  );
}

export function ProfileScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isMockMode } = useDependencies();
  const { user, isAuthenticated, signOut } = useAuth();
  const { dreams, refreshDreams } = useDreams();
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

  const favoriteCount = useMemo(
    () => dreams.filter((dream) => dream.isFavorite).length,
    [dreams],
  );

  return (
    <ScreenBackground>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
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
          {
            paddingTop: insets.top + SpacingTokens.sm,
            paddingBottom: Platform.OS === 'ios' ? insets.bottom + 88 : SpacingTokens.xl,
          },
        ]}
      >
        <View style={styles.screenHeader}>
          <Text style={[TypographyTokens.title1, { color: theme.colors.primaryText }]}>
            {t('profile.title')}
          </Text>
          <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
            {t('profile.subtitle')}
          </Text>
        </View>

        <View
          style={[
            styles.profileCard,
            {
              backgroundColor: theme.colors.cardBackground,
              borderColor: theme.colors.glassBorder,
            },
          ]}
        >
          <LinearGradient
            colors={[theme.colors.heroVeilStart, theme.colors.heroGradientMid]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.profileCardContent}>
            <View style={styles.identitySection}>
              <AvatarView
                displayName={user?.displayName ?? user?.email ?? null}
                imageUrl={user?.avatarUrl}
                size={ComponentMetrics.avatarLarge}
              />
              <View style={styles.identityText}>
                <Text
                  numberOfLines={1}
                  style={[TypographyTokens.title3, { color: theme.colors.primaryText }]}
                >
                  {isAuthenticated
                    ? user?.displayName || user?.email || t('profile.guestTitle')
                    : t('profile.guestTitle')}
                </Text>
                <Text style={[TypographyTokens.footnote, { color: theme.colors.secondaryText }]}>
                  {isAuthenticated
                    ? user?.email ?? t('profile.cloudConnected')
                    : isMockMode
                      ? t('profile.devModeStatus')
                      : t('profile.signedOutStatus')}
                </Text>
              </View>
              <Ionicons
                name={isAuthenticated ? 'cloud-done-outline' : 'person-circle-outline'}
                size={ComponentMetrics.iconSizeLarge}
                color={theme.colors.primaryAccent}
              />
            </View>

            <View
              style={[
                styles.profileDivider,
                { backgroundColor: theme.colors.subtleBorder },
              ]}
            />

            <View style={styles.statsRow}>
              <Pressable
                onPress={() => router.push('/history')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.statItem, { opacity: pressed ? 0.65 : 1 }]}
              >
                <Text style={[TypographyTokens.title2, { color: theme.colors.primaryText }]}>
                  {dreams.length}
                </Text>
                <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                  {t('profile.savedDreamsLabel')}
                </Text>
              </Pressable>

              <View
                style={[
                  styles.statDivider,
                  {
                    backgroundColor: theme.colors.subtleBorder,
                    opacity: OpacityTokens.divider,
                  },
                ]}
              />

              <Pressable
                onPress={() => router.push('/favorites')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.statItem, { opacity: pressed ? 0.65 : 1 }]}
              >
                <Text style={[TypographyTokens.title2, { color: theme.colors.primaryText }]}>
                  {favoriteCount}
                </Text>
                <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                  {t('profile.favoritesLabel')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {isDemoPreview ? (
          <View style={[styles.previewNotice, { backgroundColor: theme.colors.softLavenderSurface }]}>
            <Ionicons name="sparkles-outline" size={14} color={theme.colors.primaryAccent} />
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
              {t('history.previewTag')} · {t('history.previewNotice')}
            </Text>
          </View>
        ) : null}

        <View style={styles.groupBlock}>
          <Text
            style={[
              TypographyTokens.caption,
              styles.groupLabel,
              { color: theme.colors.mutedText },
            ]}
          >
            {t('profile.accountSection')}
          </Text>
          <CustomCard padding={0}>
            <View style={styles.menuCardContent}>
              {isAuthenticated ? (
                <ProfileMenuRow
                  icon="log-out-outline"
                  title={t('profile.signOut')}
                  onPress={() => {
                    void signOut();
                  }}
                />
              ) : (
                <ProfileMenuRow
                  icon="key-outline"
                  title={t('profile.openAuth')}
                  onPress={() => router.push('/auth')}
                />
              )}
              <RowDivider />
              <ProfileMenuRow
                icon="sparkles-outline"
                title={t('subscription.title')}
                onPress={() => router.push('/subscription')}
              />
            </View>
          </CustomCard>
        </View>

        <View style={styles.groupBlock}>
          <Text
            style={[
              TypographyTokens.caption,
              styles.groupLabel,
              { color: theme.colors.mutedText },
            ]}
          >
            {t('profile.appSection')}
          </Text>
          <CustomCard padding={0}>
            <View style={styles.menuCardContent}>
              <ProfileMenuRow
                icon="bookmark-outline"
                title={t('favorites.title')}
                trailingValue={favoriteCount > 0 ? String(favoriteCount) : undefined}
                onPress={() => router.push('/favorites')}
              />
              <RowDivider />
              <ProfileMenuRow
                icon="settings-outline"
                title={t('settings.title')}
                onPress={() => router.push('/settings')}
              />
              <RowDivider />
              <ProfileMenuRow
                icon="shield-checkmark-outline"
                title={t('legal.screenTitle')}
                onPress={() => router.push('/privacy')}
              />
            </View>
          </CustomCard>
        </View>

        <PersonalDreamProfileCard />

        <ProfilePrototypeCard />

        {__DEV__ && isMockMode ? (
          <View style={styles.groupBlock}>
            <Text
              style={[
                TypographyTokens.caption,
                styles.groupLabel,
                { color: theme.colors.mutedText },
              ]}
            >
              {t('profile.previewSection')}
            </Text>
            <CustomCard padding={0}>
              <View style={styles.menuCardContent}>
                <ProfileMenuRow
                  icon="mic-outline"
                  title={t('profile.testListeningOrb')}
                  onPress={() =>
                    router.push({ pathname: '/orb-preview', params: { mode: 'listening' } })
                  }
                />
                <RowDivider />
                <ProfileMenuRow
                  icon="sparkles-outline"
                  title={t('profile.testAnalyzingOrb')}
                  onPress={() =>
                    router.push({ pathname: '/orb-preview', params: { mode: 'analyzing' } })
                  }
                />
                <RowDivider />
                <ProfileMenuRow
                  icon="document-text-outline"
                  title={t('profile.testAnalysisTemplate')}
                  onPress={() =>
                    router.push({
                      pathname: '/analysis/[dreamId]',
                      params: { dreamId: 'preview' },
                    })
                  }
                />
                <RowDivider />
                <ProfileMenuRow
                  icon="albums-outline"
                  title={t('profile.openOnboarding')}
                  onPress={() => router.push('/onboarding')}
                />
              </View>
            </CustomCard>
          </View>
        ) : null}

        <Text
          style={[
            TypographyTokens.footnote,
            styles.disclaimer,
            { color: theme.colors.mutedText },
          ]}
        >
          {AppConstants.legal.interpretationDisclaimer}
        </Text>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: SpacingTokens.md,
    gap: SpacingTokens.xl,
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
  screenHeader: {
    gap: SpacingTokens.xs,
  },
  profileCard: {
    borderRadius: 28,
    borderWidth: ComponentMetrics.borderWidth,
    overflow: 'hidden',
  },
  profileCardContent: {
    padding: SpacingTokens.lg,
    gap: SpacingTokens.lg,
  },
  identitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  profileDivider: {
    height: ComponentMetrics.borderWidth,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: ComponentMetrics.borderWidth,
    height: 32,
  },
  groupBlock: {
    gap: SpacingTokens.xs,
  },
  groupLabel: {
    paddingHorizontal: SpacingTokens.xs,
    letterSpacing: 0.6,
  },
  menuCardContent: {
    paddingHorizontal: SpacingTokens.md,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
    minHeight: 52,
    paddingVertical: SpacingTokens.xs,
  },
  menuIcon: {
    width: 24,
    textAlign: 'center',
  },
  menuTitle: {
    flex: 1,
  },
  rowDivider: {
    height: ComponentMetrics.borderWidth,
    marginLeft: 24 + SpacingTokens.sm,
  },
  disclaimer: {
    textAlign: 'center',
    paddingHorizontal: SpacingTokens.sm,
  },
});
