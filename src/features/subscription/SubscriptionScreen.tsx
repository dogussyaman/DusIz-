import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CustomCard,
  DividerView,
  GlassCard,
  GlassSegmentedTabs,
  PremiumBadge,
  PrimaryButton,
  ScreenBackground,
} from '@/core/designSystem/components';
import { SpacingTokens } from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';

type BillingPeriod = 'monthly' | 'yearly';

interface ComparisonRow {
  key: string;
  freeIncluded: boolean;
  premiumIncluded: boolean;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  { key: 'journal', freeIncluded: true, premiumIncluded: true },
  { key: 'localPrivacy', freeIncluded: true, premiumIncluded: true },
  { key: 'moodBalance', freeIncluded: true, premiumIncluded: true },
  { key: 'unlimitedAnalysis', freeIncluded: false, premiumIncluded: true },
  { key: 'voiceRecording', freeIncluded: false, premiumIncluded: true },
  { key: 'deepTrends', freeIncluded: false, premiumIncluded: true },
  { key: 'cloudBackup', freeIncluded: false, premiumIncluded: true },
];

export function SubscriptionScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<BillingPeriod>('yearly');

  const showNotActiveAlert = () => {
    Alert.alert(t('subscription.placeholderTitle'), t('subscription.placeholderMessage'));
  };

  return (
    <ScreenBackground>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SpacingTokens.xxl },
        ]}
      >
        <GlassCard>
          <View style={styles.heroCard}>
            <PremiumBadge />
            <Text
              style={[
                TypographyTokens.title2,
                styles.centered,
                { color: theme.colors.primaryText },
              ]}
            >
              {t('subscription.heroTitle')}
            </Text>
            <Text
              style={[
                TypographyTokens.subheadline,
                styles.centered,
                { color: theme.colors.secondaryText },
              ]}
            >
              {t('subscription.heroSubtitle')}
            </Text>
          </View>
        </GlassCard>

        <GlassSegmentedTabs<BillingPeriod>
          items={[
            { key: 'monthly', label: t('subscription.monthlyLabel') },
            {
              key: 'yearly',
              label: t('subscription.yearlyLabel'),
              badge: t('subscription.yearlyBadge'),
            },
          ]}
          value={period}
          onChange={setPeriod}
        />

        <CustomCard>
          <View style={styles.priceBox}>
            <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
              {period === 'yearly'
                ? t('subscription.yearlyPlanTitle')
                : t('subscription.monthlyPlanTitle')}
            </Text>
            <Text style={[TypographyTokens.subheadline, { color: theme.colors.mutedText }]}>
              {t('subscription.pricePending')}
            </Text>
          </View>
        </CustomCard>

        <CustomCard>
          <View style={styles.compareList}>
            <View style={styles.compareHeader}>
              <Text
                style={[
                  TypographyTokens.caption,
                  styles.featureCol,
                  { color: theme.colors.mutedText },
                ]}
              >
                {t('subscription.featureColumn')}
              </Text>
              <Text
                style={[
                  TypographyTokens.caption,
                  styles.tierCol,
                  { color: theme.colors.mutedText },
                ]}
              >
                {t('subscription.freeColumn')}
              </Text>
              <Text
                style={[
                  TypographyTokens.caption,
                  styles.tierCol,
                  { color: theme.colors.primaryAccent },
                ]}
              >
                {t('common.premium')}
              </Text>
            </View>
            <DividerView />
            {COMPARISON_ROWS.map((row, idx) => (
              <View key={row.key}>
                {idx > 0 ? <View style={styles.rowGap} /> : null}
                <View style={styles.compareRow}>
                  <Text
                    style={[
                      TypographyTokens.subheadline,
                      styles.featureCol,
                      { color: theme.colors.primaryText },
                    ]}
                  >
                    {t(`subscription.features.${row.key}`)}
                  </Text>
                  <View style={styles.tierCol}>
                    <Ionicons
                      name={row.freeIncluded ? 'checkmark-circle' : 'remove-outline'}
                      size={18}
                      color={
                        row.freeIncluded ? theme.colors.success : theme.colors.mutedText
                      }
                    />
                  </View>
                  <View style={styles.tierCol}>
                    <Ionicons
                      name={row.premiumIncluded ? 'checkmark-circle' : 'remove-outline'}
                      size={18}
                      color={
                        row.premiumIncluded
                          ? theme.colors.primaryAccent
                          : theme.colors.mutedText
                      }
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>
        </CustomCard>

        <PrimaryButton
          title={t('subscription.ctaPreview')}
          icon="sparkles-outline"
          onPress={showNotActiveAlert}
        />

        <View style={styles.legalLinksBlock}>
          <Pressable onPress={showNotActiveAlert} accessibilityRole="button">
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
              {t('subscription.restorePurchases')}
            </Text>
          </Pressable>

          <View style={styles.legalInlineRow}>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/privacy', params: { tab: 'terms' } })
              }
              accessibilityRole="button"
            >
              <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
                {t('legal.tabTerms')}
              </Text>
            </Pressable>
            <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
              •
            </Text>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/privacy', params: { tab: 'privacy' } })
              }
              accessibilityRole="button"
            >
              <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
                {t('legal.tabPrivacy')}
              </Text>
            </Pressable>
            <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
              •
            </Text>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/privacy', params: { tab: 'kvkk' } })
              }
              accessibilityRole="button"
            >
              <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
                {t('legal.tabKvkk')}
              </Text>
            </Pressable>
          </View>

          <Text
            style={[
              TypographyTokens.footnote,
              styles.centered,
              { color: theme.colors.mutedText },
            ]}
          >
            {t('subscription.billingDisclaimer')}
          </Text>
        </View>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: SpacingTokens.md,
    gap: SpacingTokens.md,
  },
  heroCard: {
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  centered: {
    textAlign: 'center',
  },
  priceBox: {
    gap: 2,
    alignItems: 'center',
  },
  compareList: {
    gap: SpacingTokens.xs,
  },
  compareHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  rowGap: {
    height: 2,
  },
  featureCol: {
    flex: 1,
    paddingRight: SpacingTokens.xs,
  },
  tierCol: {
    width: 64,
    alignItems: 'center',
    textAlign: 'center',
  },
  legalLinksBlock: {
    alignItems: 'center',
    gap: SpacingTokens.xs,
    paddingTop: SpacingTokens.xxs,
  },
  legalInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
});
