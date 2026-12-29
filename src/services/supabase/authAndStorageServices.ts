import type { User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { AppError } from '../../core/errorHandling/appError';
import type { LoggingProtocol } from '../../core/utilities/privacySafeLogger';
import type { UserProfile } from '../../domain/models';
import type { StorageServiceProtocol } from '../../domain/protocols/repositories';
import type { SupabaseClientProviding } from './supabaseClientProvider';

WebBrowser.maybeCompleteAuthSession();

export interface SignUpOutcome {
  user: UserProfile | null;
  requiresEmailConfirmation: boolean;
}

export type EmailOtpPurpose = 'signup' | 'email';

export interface AuthenticationServiceProtocol {
  currentUser(): Promise<UserProfile | null>;
  signIn(email: string, password: string): Promise<UserProfile>;
  signInWithGoogle(): Promise<UserProfile>;
  signUp(email: string, password: string, displayName?: string): Promise<UserProfile>;
  signUpWithOutcome?(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<SignUpOutcome>;
  sendEmailOtp?(email: string, purpose: EmailOtpPurpose): Promise<void>;
  verifyEmailOtp?(
    email: string,
    token: string,
    purpose: EmailOtpPurpose,
  ): Promise<UserProfile>;
  signOut(): Promise<void>;
  onAuthStateChange?(listener: (user: UserProfile | null) => void): () => void;
}

function mapSupabaseAuthError(message: string): AppError {
  const lower = message.toLowerCase();
  if (
    lower.includes('provider') &&
    (lower.includes('not enabled') || lower.includes('unsupported'))
  ) {
    return AppError.invalidInput(
      'Google ile giriş Supabase Auth ayarlarında etkin değil.',
    );
  }
  if (lower.includes('invalid login credentials')) {
    return AppError.invalidInput('E-posta veya şifre hatalı.');
  }
  if (lower.includes('email not confirmed')) {
    return AppError.invalidInput(
      'E-posta adresini henüz doğrulamamışsın. Lütfen gelen kutunu kontrol et.',
    );
  }
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return AppError.invalidInput('Bu e-posta adresiyle zaten bir hesap mevcut.');
  }
  if (lower.includes('password should be at least')) {
    return AppError.invalidInput('Şifre en az 8 karakter olmalıdır.');
  }
  if (
    lower.includes('token has expired') ||
    lower.includes('invalid otp') ||
    lower.includes('otp_expired')
  ) {
    return AppError.invalidInput(
      'Doğrulama kodu hatalı veya süresi dolmuş. Lütfen tekrar kontrol et.',
    );
  }
  if (lower.includes('rate limit') || lower.includes('security purposes')) {
    return AppError.invalidInput(
      'Çok sık kod istendi. Lütfen biraz bekleyip tekrar dene.',
    );
  }
  if (lower.includes('network') || lower.includes('fetch failed')) {
    return AppError.networkUnavailable();
  }
  return AppError.unauthorized();
}

function userToProfile(
  authUser: User,
  displayName?: string | null,
  avatarUrl?: string | null,
): UserProfile {
  const metadataName = [
    authUser.user_metadata?.display_name,
    authUser.user_metadata?.full_name,
    authUser.user_metadata?.name,
  ].find((value): value is string => typeof value === 'string' && value.trim().length > 0);
  const metadataAvatar = [
    authUser.user_metadata?.avatar_url,
    authUser.user_metadata?.picture,
  ].find((value): value is string => typeof value === 'string' && value.trim().length > 0);

  return {
    id: authUser.id,
    displayName: displayName ?? metadataName ?? null,
    email: authUser.email ?? null,
    avatarUrl: avatarUrl ?? metadataAvatar ?? null,
    // Subscription tier is strictly derived server-side via user_entitlements.
    subscriptionTier: 'free',
  };
}

export class MockAuthenticationService implements AuthenticationServiceProtocol {
  async currentUser(): Promise<UserProfile | null> {
    return null;
  }

  async signIn(): Promise<UserProfile> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }

  async signInWithGoogle(): Promise<UserProfile> {
    throw AppError.notConfigured('Google ile Giriş');
  }

  async signUp(): Promise<UserProfile> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }

  async signUpWithOutcome(): Promise<SignUpOutcome> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }

  async sendEmailOtp(): Promise<void> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }

  async verifyEmailOtp(): Promise<UserProfile> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }

  async signOut(): Promise<void> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }

  onAuthStateChange(): () => void {
    return () => {};
  }
}

function normalizeOAuthRedirectUrl(rawUrl: string): string {
  // Supabase Auth (GoTrue) rejects non-loopback LAN IPs (e.g. exp://192.168.1.5:8081)
  // even when allowlisted, silently falling back to Site URL (which breaks iOS
  // ASWebAuthenticationSession scheme interception). Rewriting LAN IPv4 hosts in
  // Expo Go URLs to 127.0.0.1 passes GoTrue's loopback check while ASWebAuthenticationSession
  // intercepts the exp:// callback before any network request is made.
  return rawUrl.replace(
    /^(exp:\/\/)(?!127\.0\.0\.1(?::|\/|$))(?:\d{1,3}\.){3}\d{1,3}(:\d+)?/i,
    (_match, scheme: string, port = '') => `${scheme}127.0.0.1${port}`,
  );
}

export class SupabaseAuthenticationService implements AuthenticationServiceProtocol {
  constructor(
    private readonly clientProvider: SupabaseClientProviding,
    private readonly logger: LoggingProtocol,
  ) {}

  private async loadProfileForUser(authUser: User): Promise<UserProfile> {
    try {
      const client = this.clientProvider.requireClient();
      const { data } = await client
        .from('profiles')
        .select('display_name, avatar_path')
        .eq('id', authUser.id)
        .maybeSingle();

      return userToProfile(
        authUser,
        typeof data?.display_name === 'string' ? data.display_name : null,
        typeof data?.avatar_path === 'string' ? data.avatar_path : null,
      );
    } catch {
      return userToProfile(authUser);
    }
  }

  async currentUser(): Promise<UserProfile | null> {
    if (!this.clientProvider.isConfigured) {
      return null;
    }

    try {
      const client = this.clientProvider.requireClient();
      const { data, error } = await client.auth.getUser();
      if (error || !data.user) {
        return null;
      }
      return this.loadProfileForUser(data.user);
    } catch {
      this.logger.warning('Failed to restore Supabase auth session.', 'Supabase');
      return null;
    }
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      throw AppError.invalidInput('Lütfen e-posta ve şifreni gir.');
    }

    const client = this.clientProvider.requireClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    if (error || !data.user) {
      this.logger.warning('Supabase signIn failed.', 'Supabase');
      throw mapSupabaseAuthError(error?.message ?? 'unauthorized');
    }

    this.logger.info('Supabase signIn succeeded.', 'Supabase');
    return this.loadProfileForUser(data.user);
  }

  async signInWithGoogle(): Promise<UserProfile> {
    const client = this.clientProvider.requireClient();
    const rawRedirectTo = Linking.createURL('auth/callback');
    const redirectTo = normalizeOAuthRedirectUrl(rawRedirectTo);
    if (__DEV__) {
      console.log('[GoogleOAuth] redirectTo =', { rawRedirectTo, redirectTo });
    }
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: { prompt: 'select_account' },
      },
    });

    if (error || !data.url) {
      if (__DEV__) {
        console.log('[GoogleOAuth] init error =', error?.message ?? 'missing url');
      }
      this.logger.warning('Supabase Google OAuth initialization failed.', 'Supabase');
      throw error
        ? mapSupabaseAuthError(error.message)
        : AppError.invalidInput('Google ile giriş başlatılamadı. Lütfen tekrar dene.');
    }

    if (__DEV__) {
      try {
        const authorizeUrl = new URL(data.url);
        console.log(
          '[GoogleOAuth] authorize redirect_to =',
          authorizeUrl.searchParams.get('redirect_to'),
        );
      } catch {
        console.log('[GoogleOAuth] authorize url parse failed');
      }
    }

    let browserResult: WebBrowser.WebBrowserAuthSessionResult;
    try {
      browserResult = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    } catch {
      this.logger.warning('Google OAuth browser session failed.', 'Supabase');
      throw AppError.networkUnavailable();
    }

    if (__DEV__) {
      if (browserResult.type === 'success') {
        const parsed = Linking.parse(browserResult.url);
        console.log('[GoogleOAuth] callback =', {
          type: browserResult.type,
          scheme: parsed.scheme,
          hostname: parsed.hostname,
          path: parsed.path,
          hasCode: Boolean(parsed.queryParams?.code),
          error: parsed.queryParams?.error ?? null,
          errorCode: parsed.queryParams?.error_code ?? null,
          errorDescription: parsed.queryParams?.error_description ?? null,
        });
      } else {
        console.log('[GoogleOAuth] browserResult =', browserResult.type);
      }
    }

    if (browserResult.type !== 'success') {
      throw AppError.invalidInput('Google ile giriş iptal edildi.');
    }

    const queryParams = Linking.parse(browserResult.url).queryParams;
    const code = queryParams?.code;
    if (typeof code !== 'string' || !code) {
      this.logger.warning('Google OAuth callback did not contain an auth code.', 'Supabase');
      const callbackError = queryParams?.error_description ?? queryParams?.error;
      if (typeof callbackError === 'string') {
        throw AppError.invalidInput(
          'Google ile giriş doğrulanamadı. Google ve Supabase sağlayıcı ayarlarını kontrol et.',
        );
      }
      throw AppError.invalidInput(
        'Google ile giriş tamamlanamadı. Supabase yönlendirme ayarlarını kontrol et.',
      );
    }

    const { data: sessionData, error: exchangeError } =
      await client.auth.exchangeCodeForSession(code);
    if (exchangeError || !sessionData.user) {
      this.logger.warning('Supabase Google OAuth code exchange failed.', 'Supabase');
      throw exchangeError
        ? mapSupabaseAuthError(exchangeError.message)
        : AppError.unauthorized();
    }

    this.logger.info('Supabase Google signIn succeeded.', 'Supabase');
    return this.loadProfileForUser(sessionData.user);
  }

  async signUpWithOutcome(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<SignUpOutcome> {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      throw AppError.invalidInput('Lütfen geçerli bir e-posta adresi gir.');
    }
    if (password.length < 8) {
      throw AppError.invalidInput('Şifre en az 8 karakter olmalıdır.');
    }

    const cleanName = displayName?.trim() || undefined;
    const client = this.clientProvider.requireClient();
    const { data, error } = await client.auth.signUp({
      email: trimmedEmail,
      password,
      options: cleanName ? { data: { display_name: cleanName } } : undefined,
    });

    if (error) {
      this.logger.warning('Supabase signUp failed.', 'Supabase');
      throw mapSupabaseAuthError(error.message);
    }

    if (!data.user) {
      throw AppError.serverError();
    }

    if (!data.session) {
      this.logger.info('Supabase signUp awaiting email confirmation.', 'Supabase');
      return { user: null, requiresEmailConfirmation: true };
    }

    this.logger.info('Supabase signUp succeeded with active session.', 'Supabase');
    return {
      user: await this.loadProfileForUser(data.user),
      requiresEmailConfirmation: false,
    };
  }

  async signUp(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<UserProfile> {
    const outcome = await this.signUpWithOutcome(email, password, displayName);
    if (!outcome.user) {
      throw AppError.invalidInput(
        'Hesabın oluşturuldu! Giriş yapabilmek için e-posta adresine gönderilen doğrulama bağlantısına tıkla.',
      );
    }
    return outcome.user;
  }

  async sendEmailOtp(email: string, purpose: EmailOtpPurpose): Promise<void> {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      throw AppError.invalidInput('Lütfen geçerli bir e-posta adresi gir.');
    }

    const client = this.clientProvider.requireClient();
    const { error } =
      purpose === 'signup'
        ? await client.auth.resend({ type: 'signup', email: trimmedEmail })
        : await client.auth.signInWithOtp({
            email: trimmedEmail,
            options: { shouldCreateUser: false },
          });

    if (error) {
      this.logger.warning('Supabase OTP send failed.', 'Supabase');
      throw mapSupabaseAuthError(error.message);
    }
    this.logger.info('Supabase email OTP sent.', 'Supabase');
  }

  async verifyEmailOtp(
    email: string,
    token: string,
    purpose: EmailOtpPurpose,
  ): Promise<UserProfile> {
    const trimmedEmail = email.trim().toLowerCase();
    const cleanToken = token.replace(/\D/g, '').trim();
    if (cleanToken.length < 6) {
      throw AppError.invalidInput('Lütfen e-postana gelen 6 haneli kodu gir.');
    }

    const client = this.clientProvider.requireClient();
    const { data, error } = await client.auth.verifyOtp({
      email: trimmedEmail,
      token: cleanToken,
      type: purpose,
    });

    if (error || !data.user) {
      this.logger.warning('Supabase OTP verification failed.', 'Supabase');
      throw mapSupabaseAuthError(error?.message ?? 'invalid otp');
    }

    this.logger.info('Supabase email OTP verified.', 'Supabase');
    return this.loadProfileForUser(data.user);
  }

  async signOut(): Promise<void> {
    const client = this.clientProvider.requireClient();
    const { error } = await client.auth.signOut();
    if (error) {
      this.logger.warning('Supabase signOut returned an error.', 'Supabase');
      throw AppError.serverError();
    }
    this.logger.info('Supabase signOut completed.', 'Supabase');
  }

  onAuthStateChange(listener: (user: UserProfile | null) => void): () => void {
    if (!this.clientProvider.isConfigured) {
      return () => {};
    }

    const client = this.clientProvider.requireClient();
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        listener(null);
        return;
      }
      void this.loadProfileForUser(session.user).then(listener);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }
}

export class SupabaseStorageService implements StorageServiceProtocol {
  private readonly avatarBucket = 'avatars';

  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async uploadAvatar(data: Uint8Array, userId: string): Promise<string> {
    const client = this.clientProvider.requireClient();
    const path = `${userId}/avatar.webp`;
    const { error } = await client.storage.from(this.avatarBucket).upload(path, data, {
      contentType: 'image/webp',
      upsert: true,
    });
    if (error) {
      throw AppError.serverError();
    }
    return path;
  }

  async deleteAvatar(userId: string): Promise<void> {
    const client = this.clientProvider.requireClient();
    const path = `${userId}/avatar.webp`;
    const { error } = await client.storage.from(this.avatarBucket).remove([path]);
    if (error) {
      throw AppError.serverError();
    }
  }
}
