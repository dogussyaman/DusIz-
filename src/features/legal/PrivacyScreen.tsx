import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppConstants } from '@/core/constants/appConstants';
import {
  CustomCard,
  DividerView,
  GlassSegmentedTabs,
  ScreenBackground,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';

export type LegalTab = 'kvkk' | 'privacy' | 'terms';

function parseInitialTab(raw?: string): LegalTab {
  if (raw === 'privacy' || raw === 'terms' || raw === 'kvkk') {
    return raw;
  }
  return 'kvkk';
}

interface LegalSection {
  title: string;
  body: string;
}

export function PrivacyScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<LegalTab>(() =>
    parseInitialTab(typeof params.tab === 'string' ? params.tab : undefined),
  );

  const tabs: { key: LegalTab; label: string }[] = [
    { key: 'kvkk', label: t('legal.tabKvkk') },
    { key: 'privacy', label: t('legal.tabPrivacy') },
    { key: 'terms', label: t('legal.tabTerms') },
  ];

  const sectionsByTab: Record<LegalTab, LegalSection[]> = {
    kvkk: [
      { title: t('legal.kvkk.controllerTitle'), body: t('legal.kvkk.controllerBody') },
      { title: t('legal.kvkk.dataTitle'), body: t('legal.kvkk.dataBody') },
      { title: t('legal.kvkk.purposeTitle'), body: t('legal.kvkk.purposeBody') },
      { title: t('legal.kvkk.transferTitle'), body: t('legal.kvkk.transferBody') },
      { title: t('legal.kvkk.rightsTitle'), body: t('legal.kvkk.rightsBody') },
    ],
    privacy: [
      { title: t('legal.privacy.localFirstTitle'), body: t('legal.privacy.localFirstBody') },
      { title: t('legal.privacy.aiTitle'), body: t('legal.privacy.aiBody') },
      { title: t('legal.privacy.micTitle'), body: t('legal.privacy.micBody') },
      { title: t('legal.privacy.noAdsTitle'), body: t('legal.privacy.noAdsBody') },
    ],
    terms: [
      { title: t('legal.terms.scopeTitle'), body: t('legal.terms.scopeBody') },
      { title: t('legal.terms.healthTitle'), body: t('legal.terms.healthBody') },
      { title: t('legal.terms.subscriptionTitle'), body: t('legal.terms.subscriptionBody') },
      { title: t('legal.terms.updatesTitle'), body: t('legal.terms.updatesBody') },
    ],
  };

  const activeSections = sectionsByTab[activeTab];

  return (
    <ScreenBackground>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SpacingTokens.xxl },
        ]}
      >
        <View
          style={[
            styles.noticeBanner,
            {
              backgroundColor: theme.colors.cardBackground,
              borderColor: theme.colors.subtleBorder,
            },
          ]}
        >
          <Ionicons
            name="information-circle-outline"
            size={ComponentMetrics.iconSizeSmall}
            color={theme.colors.primaryAccent}
          />
          <Text style={[TypographyTokens.footnote, styles.flexText, { color: theme.colors.secondaryText }]}>
            {t('legal.templateNotice')}
          </Text>
        </View>

        <GlassSegmentedTabs
          items={tabs}
          value={activeTab}
          onChange={setActiveTab}
        />

        <CustomCard>
          <View style={styles.sectionList}>
            <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
              {t('legal.lastUpdated')}
            </Text>
            {activeSections.map((section, index) => (
              <View key={section.title} style={styles.sectionItem}>
                {index > 0 ? <DividerView /> : null}
                <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                  {section.title}
                </Text>
                <Text
                  style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}
                >
                  {section.body}
                </Text>
              </View>
            ))}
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
    gap: SpacingTokens.md,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SpacingTokens.xs,
    padding: SpacingTokens.sm,
    borderRadius: RadiusTokens.md,
    borderWidth: ComponentMetrics.borderWidth,
  },
  flexText: {
    flex: 1,
  },
  sectionList: {
    gap: SpacingTokens.md,
  },
  sectionItem: {
    gap: SpacingTokens.xs,
  },
});
