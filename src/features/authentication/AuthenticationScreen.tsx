import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
import { useDependencies } from '@/di/DependencyProvider';
import { useAuth } from '@/features/authentication/AuthContext';
import type { EmailOtpPurpose } from '@/services/supabase/authAndStorageServices';

type AuthMode = 'signIn' | 'signUp';
type AuthStep = 'form' | 'otp';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

export function AuthenticationScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const { isSupabaseReady } = useDependencies();
  const { signIn, signInWithGoogle, signUp, sendEmailOtp, verifyEmailOtp } = useAuth();

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const [mode, setMode] = useState<AuthMode>('signIn');
  const [step, setStep] = useState<AuthStep>('form');
  const [otpPurpose, setOtpPurpose] = useState<EmailOtpPurpose>('signup');

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const showPendingNotice = (serviceLabel: string) => {
    setStatusMessage(AppError.notConfigured(serviceLabel).userMessage);
  };

  const enterOtpStep = (purpose: EmailOtpPurpose, notice: string) => {
    setOtpPurpose(purpose);
    setOtpCode('');
    setStep('otp');
    setCooldown(RESEND_COOLDOWN_SECONDS);
    setStatusMessage(notice);
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }, 60);
  };

  const handleSubmitEmail = async () => {
    if (!isSupabaseReady) {
      showPendingNotice('Kimlik Doğrulama (Supabase Auth)');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setStatusMessage('Lütfen geçerli bir e-posta adresi gir.');
      return;
    }
    if (password.length < (mode === 'signUp' ? 8 : 1)) {
      setStatusMessage(
        mode === 'signUp'
          ? 'Şifre en az 8 karakter olmalıdır.'
          : 'Lütfen şifreni gir.',
      );
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      if (mode === 'signIn') {
        await signIn(trimmedEmail, password);
        router.back();
        return;
      }

      const outcome = await signUp(trimmedEmail, password, displayName.trim() || undefined);
      if (outcome.requiresEmailConfirmation) {
        enterOtpStep(
          'signup',
          `${trimmedEmail} adresine 6 haneli doğrulama kodu gönderdik.`,
        );
        return;
      }
      router.back();
    } catch (error) {
      if (error instanceof AppError) {
        // If the account exists but isn't confirmed yet, guide straight to OTP verification.
        if (error.userMessage.toLowerCase().includes('doğrulamamış')) {
          try {
            await sendEmailOtp(trimmedEmail, 'signup');
            enterOtpStep(
              'signup',
              `Hesabın henüz doğrulanmamış. ${trimmedEmail} adresine yeni bir 6 haneli kod gönderdik.`,
            );
            return;
          } catch {
            setStatusMessage(error.userMessage);
            return;
          }
        }
        setStatusMessage(error.userMessage);
      } else {
        setStatusMessage(AppError.unknown().userMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isSupabaseReady) {
      showPendingNotice('Google ile Giriş (Supabase Auth)');
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      await signInWithGoogle();
      router.back();
    } catch (error) {
      setStatusMessage(
        error instanceof AppError ? error.userMessage : AppError.unknown().userMessage,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestLoginOtp = async () => {
    if (!isSupabaseReady) {
      showPendingNotice('Kod ile Giriş (Supabase Auth)');
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setStatusMessage('Kod gönderebilmemiz için önce e-posta adresini gir.');
      emailRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      await sendEmailOtp(trimmedEmail, 'email');
      enterOtpStep(
        'email',
        `${trimmedEmail} adresine tek kullanımlık 6 haneli giriş kodu gönderdik.`,
      );
    } catch (error) {
      setStatusMessage(
        error instanceof AppError ? error.userMessage : AppError.unknown().userMessage,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const cleanCode = (codeOverride ?? otpCode).replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (cleanCode.length < OTP_LENGTH) {
      setStatusMessage('Lütfen e-postana gelen 6 haneli kodu eksiksiz gir.');
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      await verifyEmailOtp(email.trim(), cleanCode, otpPurpose);
      router.back();
    } catch (error) {
      setStatusMessage(
        error instanceof AppError ? error.userMessage : AppError.unknown().userMessage,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      await sendEmailOtp(email.trim(), otpPurpose);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStatusMessage('Yeni doğrulama kodu e-posta adresine gönderildi.');
    } catch (error) {
      setStatusMessage(
        error instanceof AppError ? error.userMessage : AppError.unknown().userMessage,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setOtpCode(digitsOnly);
    if (digitsOnly.length === OTP_LENGTH && !isSubmitting) {
      void handleVerifyOtp(digitsOnly);
    }
  };

  return (
    <ScreenBackground>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 92 : 0}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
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
              {step === 'otp'
                ? 'Kodu doğrula'
                : mode === 'signIn'
                  ? 'Tekrar hoş geldin'
                  : 'Hesabını oluştur'}
            </Text>
            <Text
              style={[
                TypographyTokens.subheadline,
                styles.centered,
                { color: theme.colors.secondaryText },
              ]}
            >
              {step === 'otp'
                ? 'E-postana gelen 6 haneli kodu gir. iPhone/Android Mail önerisi klavyenin üstünde göründüğünde tek dokunuşla doldurabilirsin.'
                : 'Rüyalarını güvenle yedeklemek için giriş yöntemini seçebilir veya misafir olarak devam edebilirsin.'}
            </Text>
          </View>

          {step === 'otp' ? (
            <GlassCard>
              <View style={styles.form}>
                <CustomTextField
                  label={`6 Haneli Doğrulama Kodu (${email.trim()})`}
                  placeholder="123456"
                  value={otpCode}
                  onChangeText={handleOtpChange}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  maxLength={OTP_LENGTH}
                  autoFocus
                  textAlign="center"
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    void handleVerifyOtp();
                  }}
                />
                <PrimaryButton
                  title={isSubmitting ? 'Doğrulanıyor...' : 'Doğrula ve Giriş Yap'}
                  disabled={isSubmitting || otpCode.length < OTP_LENGTH}
                  onPress={() => {
                    void handleVerifyOtp();
                  }}
                />
                <SecondaryButton
                  title={
                    cooldown > 0
                      ? `Kodu Tekrar Gönder (${cooldown} sn)`
                      : 'Kodu Tekrar Gönder'
                  }
                  disabled={cooldown > 0 || isSubmitting}
                  onPress={() => {
                    void handleResendOtp();
                  }}
                />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setStep('form');
                    setOtpCode('');
                    setStatusMessage(null);
                  }}
                  style={styles.guestLink}
                >
                  <Text
                    style={[TypographyTokens.subheadline, { color: theme.colors.primaryAccent }]}
                  >
                    E-postayı değiştir / geri dön
                  </Text>
                </Pressable>
              </View>
            </GlassCard>
          ) : (
            <>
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
                  title={isSubmitting ? 'Google açılıyor...' : 'Google ile Devam Et'}
                  icon="logo-google"
                  disabled={isSubmitting}
                  onPress={() => {
                    void handleGoogleSignIn();
                  }}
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
                      autoComplete="name"
                      textContentType="name"
                      returnKeyType="next"
                      onSubmitEditing={() => emailRef.current?.focus()}
                    />
                  ) : null}
                  <CustomTextField
                    inputRef={emailRef}
                    label="E-posta"
                    placeholder="ornek@eposta.com"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                  />
                  <CustomTextField
                    inputRef={passwordRef}
                    label="Şifre"
                    placeholder="••••••••"
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                    secureTextEntry
                    autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
                    textContentType={mode === 'signUp' ? 'newPassword' : 'password'}
                    returnKeyType="done"
                    onSubmitEditing={() => {
                      void handleSubmitEmail();
                    }}
                  />
                  <PrimaryButton
                    title={
                      isSubmitting
                        ? 'İşleniyor...'
                        : mode === 'signIn'
                          ? 'E-posta ile Giriş Yap'
                          : 'Hesap Oluştur'
                    }
                    disabled={isSubmitting}
                    onPress={() => {
                      void handleSubmitEmail();
                    }}
                  />
                  {mode === 'signIn' ? (
                    <Pressable
                      accessibilityRole="button"
                      disabled={isSubmitting}
                      onPress={() => {
                        void handleRequestLoginOtp();
                      }}
                      style={styles.otpLink}
                    >
                      <Text
                        style={[
                          TypographyTokens.subheadline,
                          { color: theme.colors.primaryAccent },
                        ]}
                      >
                        Şifre yerine e-posta kodu (OTP) ile gir
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </GlassCard>
            </>
          )}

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
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: SpacingTokens.md,
    gap: SpacingTokens.md,
    paddingBottom: SpacingTokens.xxl * 3,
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
  otpLink: {
    alignItems: 'center',
    paddingTop: SpacingTokens.xxs,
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
