import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { DreamAssets } from '@/core/designSystem/assets';
import {
  CustomTextField,
  DividerView,
  GlassCard,
  GlassSegmentedTabs,
  PrimaryButton,
  ScreenBackground,
  SecondaryButton,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { AppError } from '@/core/errorHandling/appError';

type AuthMode = 'signIn' | 'signUp';

export function AuthenticationScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();

  const [mode, setMode] = useState<AuthMode>('signIn');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const showPendingNotice = (serviceLabel: string) => {
    setStatusMessage(AppError.notConfigured(serviceLabel).userMessage);
  };

  return (
    <ScreenBackground>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <View style={styles.heroOrbWrap}>
            <Image source={DreamAssets.orbHero} style={styles.heroOrb} resizeMode="cover" />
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
          <Text style={[TypographyTokens.title2, { color: theme.colors.primaryText }]}>
            {mode === 'signIn' ? 'Tekrar hoş geldin' : 'Hesabını oluştur'}
          </Text>
          <Text
            style={[
              TypographyTokens.subheadline,
              styles.centered,
              { color: theme.colors.secondaryText },
            ]}
          >
            Rüyalarını güvenle yedeklemek için giriş yöntemini seçebilir veya misafir olarak
            devam edebilirsin.
          </Text>
        </View>

        <GlassSegmentedTabs<AuthMode>
          items={[
            { key: 'signIn', label: 'Giriş Yap' },
            { key: 'signUp', label: 'Kayıt Ol' },
          ]}
          value={mode}
          onChange={(nextMode) => {
            setMode(nextMode);
            setStatusMessage(null);
          }}
        />

        <View style={styles.socialGroup}>
          <Pressable
            accessibilityRole="button"
            onPress={() => showPendingNotice('Apple ile Giriş (Supabase Auth)')}
            style={[styles.appleButton, { backgroundColor: theme.colors.darkPill }]}
          >
            <Ionicons name="logo-apple" size={18} color={theme.colors.onDarkPill} />
            <Text style={[TypographyTokens.bodyEmphasis, { color: theme.colors.onDarkPill }]}>
              Apple ile Devam Et
            </Text>
          </Pressable>

          <SecondaryButton
            title="Google ile Devam Et"
            icon="logo-google"
            onPress={() => showPendingNotice('Google ile Giriş (Supabase Auth)')}
          />
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerFlex}>
            <DividerView />
          </View>
          <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
            veya e-posta ile
          </Text>
          <View style={styles.dividerFlex}>
            <DividerView />
          </View>
        </View>

        <GlassCard>
          <View style={styles.form}>
            {mode === 'signUp' ? (
              <CustomTextField
                label="Ad Soyad (İsteğe bağlı)"
                placeholder="Örn. Ayşe Yılmaz"
                value={displayName}
                onChangeText={setDisplayName}
              />
            ) : null}
            <CustomTextField
              label="E-posta"
              placeholder="ornek@eposta.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <CustomTextField
              label="Şifre"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              autoCapitalize="none"
              secureTextEntry
            />
            <PrimaryButton
              title={mode === 'signIn' ? 'E-posta ile Giriş Yap' : 'Hesap Oluştur'}
              onPress={() => showPendingNotice('Kimlik Doğrulama (Supabase Auth)')}
            />
          </View>
        </GlassCard>

        {statusMessage ? (
          <GlassCard padding={SpacingTokens.sm}>
            <Text style={[TypographyTokens.footnote, { color: theme.colors.primaryText }]}>
              {statusMessage}
            </Text>
          </GlassCard>
        ) : null}

        <View style={styles.legalRow}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/privacy', params: { tab: 'kvkk' } })
            }
            accessibilityRole="button"
          >
            <Text style={[TypographyTokens.footnote, { color: theme.colors.primaryAccent }]}>
              {t('legal.tabKvkk')}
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
            <Text style={[TypographyTokens.footnote, { color: theme.colors.primaryAccent }]}>
              {t('legal.tabPrivacy')}
            </Text>
          </Pressable>
          <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
            •
          </Text>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/privacy', params: { tab: 'terms' } })
            }
            accessibilityRole="button"
          >
            <Text style={[TypographyTokens.footnote, { color: theme.colors.primaryAccent }]}>
              {t('legal.tabTerms')}
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          style={styles.guestLink}
        >
          <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
            Misafir olarak devam et
          </Text>
        </Pressable>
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
  hero: {
    alignItems: 'center',
    gap: SpacingTokens.xs,
    paddingTop: SpacingTokens.xs,
  },
  heroOrbWrap: {
    width: 84,
    height: 84,
    borderRadius: 42,
    overflow: 'hidden',
    marginBottom: SpacingTokens.xxs,
  },
  heroOrb: {
    width: '100%',
    height: '100%',
  },
  centered: {
    textAlign: 'center',
    paddingHorizontal: SpacingTokens.sm,
  },
  socialGroup: {
    gap: SpacingTokens.xs,
  },
  appleButton: {
    minHeight: ComponentMetrics.secondaryButtonHeight,
    borderRadius: RadiusTokens.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SpacingTokens.xs,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  dividerFlex: {
    flex: 1,
  },
  form: {
    gap: SpacingTokens.md,
  },
  guestLink: {
    alignItems: 'center',
    paddingVertical: SpacingTokens.xs,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: SpacingTokens.xs,
  },
});
