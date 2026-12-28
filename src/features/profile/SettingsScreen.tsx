import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppConstants } from '@/core/constants/appConstants';
import { CustomCard, DividerView, ScreenBackground } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  OpacityTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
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
  const { environment, isSupabaseReady } = useDependencies();
  const { dreams, deleteDream } = useDreams();

  const [reminderEnabled, setReminderEnabled] = useState(false);

  const handleToggleReminder = (nextValue: boolean) => {
    setReminderEnabled(nextValue);
    if (nextValue) {
      Alert.alert(
        t('settings.reminderTitle'),
        t('settings.reminderPlaceholderMessage'),
      );
    }
  };

  const handleExportPress = () => {
    Alert.alert(t('settings.exportData'), t('settings.exportDataMessage'));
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
            void Promise.all(dreams.map((dream) => deleteDream(dream.id)));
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
              <View style={styles.switchRow}>
                <Ionicons
                  name="notifications-outline"
                  size={ComponentMetrics.iconSizeMedium}
                  color={theme.colors.secondaryText}
                  style={styles.actionIcon}
                />
                <View style={styles.switchText}>
                  <Text style={[TypographyTokens.callout, { color: theme.colors.primaryText }]}>
                    {t('settings.reminderTitle')}
                  </Text>
                  <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                    {t('settings.reminderSubtitle')}
                  </Text>
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={handleToggleReminder}
                  trackColor={{
                    false: theme.colors.subtleBorder,
                    true: theme.colors.primaryAccent,
                  }}
                />
              </View>
              <InsetDivider />
              <ActionRow
                icon="language-outline"
                title={t('settings.languageLabel')}
                value={activeLanguageLabel}
                onPress={() =>
                  Alert.alert(t('settings.languageLabel'), t('settings.languageNotice'))
                }
              />
              <InsetDivider />
              <View style={styles.switchRow}>
                <Ionicons
                  name="phone-portrait-outline"
                  size={ComponentMetrics.iconSizeMedium}
                  color={theme.colors.secondaryText}
                  style={styles.actionIcon}
                />
                <View style={styles.switchText}>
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
              <InsetDivider />
              <ActionRow
                icon="download-outline"
                title={t('settings.exportData')}
                onPress={handleExportPress}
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

        <CustomCard>
          <View style={styles.section}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              {t('settings.appInfoTitle')}
            </Text>
            <DividerView />
            <InfoRow
              title={t('settings.brandNameLabel')}
              value={environment.brandDisplayName}
            />
            <InfoRow
              title={t('settings.codeNameLabel')}
              value={AppConstants.brand.codeName}
            />
            <InfoRow title={t('settings.environmentLabel')} value={environment.kind} />
            <InfoRow
              title={t('settings.backendStatusLabel')}
              value={
                isSupabaseReady
                  ? t('settings.backendConfigured')
                  : t('settings.backendMock')
              }
            />
          </View>
        </CustomCard>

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
  groupLabel: {
    paddingHorizontal: SpacingTokens.xs,
    letterSpacing: 0.6,
  },
  cardList: {
    paddingHorizontal: SpacingTokens.md,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
    minHeight: 50,
    paddingVertical: SpacingTokens.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
    minHeight: 56,
    paddingVertical: SpacingTokens.xs,
  },
  switchText: {
    flex: 1,
    gap: 1,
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
  section: {
    gap: SpacingTokens.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
});
