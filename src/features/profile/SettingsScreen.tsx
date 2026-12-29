import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppConstants } from '@/core/constants/appConstants';
import { CustomCard, ScreenBackground } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  OpacityTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme, useThemePreference, type ThemeMode } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { useDependencies } from '@/di/DependencyProvider';
import { useDreams } from '@/features/dreams/DreamsContext';

function InfoRow({ title, value }: { title: string; value: string }): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={styles.row}>
      <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
        {title}
      </Text>
      <Text style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}>
        {value}
      </Text>
    </View>
  );
}

function ActionRow({
  icon,
  title,
  value,
  destructive = false,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value?: string;
  destructive?: boolean;
  onPress: () => void;
}): React.JSX.Element {
  const theme = useAppTheme();
  const tint = destructive ? theme.colors.error : theme.colors.primaryText;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.actionRow, { opacity: pressed ? 0.65 : 1 }]}
    >
      <Ionicons
        name={icon}
        size={ComponentMetrics.iconSizeMedium}
        color={destructive ? theme.colors.error : theme.colors.secondaryText}
        style={styles.actionIcon}
      />
      <Text
        numberOfLines={1}
        style={[TypographyTokens.callout, styles.actionTitle, { color: tint }]}
      >
        {title}
      </Text>
      {value ? (
        <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
          {value}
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

function StatusRow({
  icon,
  title,
  subtitle,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: string;
}): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={styles.statusRow}>
      <Ionicons
        name={icon}
        size={ComponentMetrics.iconSizeMedium}
        color={theme.colors.secondaryText}
        style={styles.statusIcon}
      />
      <View style={styles.statusText}>
        <Text style={[TypographyTokens.callout, { color: theme.colors.primaryText }]}>
          {title}
        </Text>
        <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
          {subtitle}
        </Text>
      </View>
      <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
        {value}
      </Text>
    </View>
  );
}

function InsetDivider(): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.insetDivider,
        {
          backgroundColor: theme.colors.subtleBorder,
          opacity: OpacityTokens.divider,
        },
      ]}
    />
  );
}

export function SettingsScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isSupabaseReady } = useDependencies();
  const { themeMode, setThemeMode } = useThemePreference();
  const { dreams, deleteDream, refreshDreams } = useDreams();

  const deleteAllDreams = async () => {
    const results = await Promise.allSettled(
      dreams.map((dream) => deleteDream(dream.id)),
    );
    if (results.some((result) => result.status === 'rejected')) {
      await refreshDreams();
      Alert.alert(t('settings.deleteAllErrorTitle'), t('settings.deleteAllErrorMessage'));
      return;
    }
    Alert.alert(t('settings.deleteAllSuccessTitle'), t('settings.deleteAllSuccessMessage'));
  };

  const handleDeleteAllDreams = () => {
    if (dreams.length === 0) {
      Alert.alert(t('settings.deleteAllTitle'), t('settings.deleteAllEmpty'));
      return;
    }

    Alert.alert(
      t('settings.deleteAllConfirmTitle'),
      t('settings.deleteAllConfirmMessage', { count: dreams.length }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('analysis.deleteButton'),
          style: 'destructive',
          onPress: () => {
            void deleteAllDreams();
          },
        },
      ],
    );
  };

  const activeLanguageLabel = i18n.language.startsWith('tr') ? 'Türkçe' : 'English';

  return (
    <ScreenBackground>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SpacingTokens.xxl },
        ]}
      >
        <View style={styles.screenHeader}>
          <View style={styles.settingsIntro}>
            <View
              style={[
                styles.headerIcon,
                { backgroundColor: theme.colors.softLavenderSurface },
              ]}
            >
              <Ionicons
                name="options-outline"
                size={ComponentMetrics.iconSizeLarge}
                color={theme.colors.primaryAccent}
              />
            </View>
            <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
              {t('settings.subtitle')}
            </Text>
          </View>
        </View>

        <View style={styles.groupBlock}>
          <Text
            style={[
              TypographyTokens.caption,
              styles.groupLabel,
              { color: theme.colors.mutedText },
            ]}
          >
            {t('settings.preferencesSection')}
          </Text>
          <CustomCard padding={0}>
            <View style={styles.cardList}>
              <View style={styles.themePreference}>
                <View style={styles.themePreferenceHeading}>
                  <Text style={[TypographyTokens.callout, { color: theme.colors.primaryText }]}>
                    {t('settings.themeLabel')}
                  </Text>
                  <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                    {t('settings.themeSubtitle')}
                  </Text>
                </View>
                <View style={styles.themeChoices}>
                  {([
                    { mode: 'system', label: t('settings.themeSystem'), icon: 'phone-portrait-outline' },
                    { mode: 'light', label: t('settings.themeLight'), icon: 'sunny-outline' },
                    { mode: 'dark', label: t('settings.themeDark'), icon: 'moon-outline' },
                  ] as const).map((choice) => {
                    const selected = themeMode === choice.mode;
                    return (
                      <Pressable
                        key={choice.mode}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => void setThemeMode(choice.mode as ThemeMode)}
                        style={({ pressed }) => [
                          styles.themeChoice,
                          {
                            backgroundColor: selected
                              ? theme.colors.softLavenderSurface
                              : theme.colors.elevatedSurface,
                            borderColor: selected
                              ? theme.colors.primaryAccent
                              : theme.colors.subtleBorder,
                            opacity: pressed ? 0.72 : 1,
                          },
                        ]}
                      >
                        <Ionicons
                          name={choice.icon}
                          size={18}
                          color={selected ? theme.colors.primaryAccent : theme.colors.secondaryText}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            TypographyTokens.caption,
                            { color: selected ? theme.colors.primaryAccent : theme.colors.secondaryText },
                          ]}
                        >
                          {choice.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <InsetDivider />
              <StatusRow
                icon="notifications-outline"
                title={t('settings.reminderTitle')}
                subtitle={t('settings.reminderSubtitle')}
                value={t('settings.comingSoon')}
              />
              <InsetDivider />
              <InfoRow
                title={t('settings.languageLabel')}
                value={`${activeLanguageLabel} · ${t('settings.deviceLanguage')}`}
              />
              <InsetDivider />
              <View style={styles.statusRow}>
                <Ionicons
                  name="phone-portrait-outline"
                  size={ComponentMetrics.iconSizeMedium}
                  color={theme.colors.secondaryText}
                  style={styles.statusIcon}
                />
                <View style={styles.statusText}>
                  <Text style={[TypographyTokens.callout, { color: theme.colors.primaryText }]}>
                    {t('settings.storageLabel')}
                  </Text>
                  <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                    {isSupabaseReady
                      ? t('settings.storageCloud')
                      : t('settings.storageLocal')}
                  </Text>
                </View>
              </View>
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
            {t('settings.privacySection')}
          </Text>
          <CustomCard padding={0}>
            <View style={styles.cardList}>
              <ActionRow
                icon="shield-checkmark-outline"
                title={t('legal.tabKvkk')}
                onPress={() =>
                  router.push({ pathname: '/privacy', params: { tab: 'kvkk' } })
                }
              />
              <InsetDivider />
              <ActionRow
                icon="lock-closed-outline"
                title={t('legal.tabPrivacy')}
                onPress={() =>
                  router.push({ pathname: '/privacy', params: { tab: 'privacy' } })
                }
              />
              <InsetDivider />
              <ActionRow
                icon="document-text-outline"
                title={t('legal.tabTerms')}
                onPress={() =>
                  router.push({ pathname: '/privacy', params: { tab: 'terms' } })
                }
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
            {t('settings.dataSection')}
          </Text>
          <CustomCard padding={0}>
            <View style={styles.cardList}>
              <StatusRow
                icon="download-outline"
                title={t('settings.exportData')}
                subtitle={t('settings.exportSubtitle')}
                value={t('settings.comingSoon')}
              />
              <InsetDivider />
              <ActionRow
                icon="trash-outline"
                title={t('settings.deleteAllTitle')}
                value={dreams.length > 0 ? String(dreams.length) : undefined}
                destructive
                onPress={handleDeleteAllDreams}
              />
            </View>
          </CustomCard>
        </View>

        <CustomCard padding={SpacingTokens.sm}>
          <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
            {AppConstants.legal.interpretationDisclaimer}
          </Text>
        </CustomCard>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: SpacingTokens.md,
    gap: SpacingTokens.lg,
  },
  groupBlock: {
    gap: SpacingTokens.xs,
  },
  screenHeader: {
    marginBottom: SpacingTokens.xs,
  },
  settingsIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: ComponentMetrics.iconButtonSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupLabel: {
    paddingHorizontal: SpacingTokens.xs,
    letterSpacing: 0.6,
  },
  cardList: {
    paddingHorizontal: SpacingTokens.md,
  },
  themePreference: {
    paddingVertical: SpacingTokens.md,
    gap: SpacingTokens.sm,
  },
  themePreferenceHeading: {
    gap: 3,
  },
  themeChoices: {
    flexDirection: 'row',
    gap: SpacingTokens.xs,
  },
  themeChoice: {
    flex: 1,
    minHeight: 62,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 4,
    paddingVertical: SpacingTokens.xs,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
    minHeight: 50,
    paddingVertical: SpacingTokens.xs,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
    minHeight: 56,
    paddingVertical: SpacingTokens.xs,
  },
  statusText: {
    flex: 1,
    gap: 2,
  },
  statusIcon: {
    width: 24,
    textAlign: 'center',
  },
  actionIcon: {
    width: 24,
    textAlign: 'center',
  },
  actionTitle: {
    flex: 1,
  },
  insetDivider: {
    height: ComponentMetrics.borderWidth,
    marginLeft: 24 + SpacingTokens.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
});
