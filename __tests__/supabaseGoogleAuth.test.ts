import type { User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { PrivacySafeLogger } from '@/core/utilities/privacySafeLogger';
import {
  SupabaseAuthenticationService,
} from '@/services/supabase/authAndStorageServices';
import type { SupabaseClientProviding } from '@/services/supabase/supabaseClientProvider';

jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  createURL: jest.fn(() => 'dreamguide://auth/callback'),
  parse: jest.fn((url: string) => ({
    queryParams: Object.fromEntries(new URL(url).searchParams.entries()),
  })),
}));

afterEach(() => {
  jest.restoreAllMocks();
});

function createService() {
  const user = {
    id: 'google-user-id',
    email: 'google@example.com',
    user_metadata: {
      full_name: 'Google User',
      picture: 'https://example.com/avatar.png',
    },
  } as unknown as User;
  const profileQuery = {
    select: jest.fn(),
    eq: jest.fn(),
    maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
  };
  profileQuery.select.mockReturnValue(profileQuery);
  profileQuery.eq.mockReturnValue(profileQuery);

  const auth = {
    signInWithOAuth: jest.fn().mockResolvedValue({
      data: { url: 'https://example.supabase.co/auth/v1/authorize?provider=google' },
      error: null,
    }),
    exchangeCodeForSession: jest.fn().mockResolvedValue({
      data: { user, session: null },
      error: null,
    }),
  };
  const client = {
    auth,
    from: jest.fn().mockReturnValue(profileQuery),
  } as unknown as ReturnType<SupabaseClientProviding['requireClient']>;
  const clientProvider: SupabaseClientProviding = {
    isConfigured: true,
    requireClient: () => client,
  };

  return {
    service: new SupabaseAuthenticationService(clientProvider, new PrivacySafeLogger(false)),
    auth,
    user,
  };
}

describe('Supabase Google authentication', () => {
  it('exchanges the OAuth callback code and maps Google profile metadata', async () => {
    const redirectTo = Linking.createURL('auth/callback');
    const { service, auth, user } = createService();
    const browser = jest
      .spyOn(WebBrowser, 'openAuthSessionAsync')
      .mockResolvedValue({
        type: 'success',
        url: `${redirectTo}?code=oauth-code`,
      });

    await expect(service.signInWithGoogle()).resolves.toMatchObject({
      id: user.id,
      email: user.email,
      displayName: 'Google User',
      avatarUrl: 'https://example.com/avatar.png',
    });

    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: { prompt: 'select_account' },
      },
    });
    expect(browser).toHaveBeenCalledWith(
      'https://example.supabase.co/auth/v1/authorize?provider=google',
      redirectTo,
    );
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('oauth-code');
  });

  it('rewrites Expo Go LAN IPv4 redirect URLs to loopback 127.0.0.1 for Supabase GoTrue', async () => {
    const lanUrl = 'exp://192.168.1.5:8081/--/auth/callback';
    const expectedRedirect = 'exp://127.0.0.1:8081/--/auth/callback';
    jest.spyOn(Linking, 'createURL').mockReturnValue(lanUrl);
    const { service, auth } = createService();
    const browser = jest
      .spyOn(WebBrowser, 'openAuthSessionAsync')
      .mockResolvedValue({
        type: 'success',
        url: `${expectedRedirect}?code=oauth-code`,
      });

    await service.signInWithGoogle();

    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: expectedRedirect,
        skipBrowserRedirect: true,
        queryParams: { prompt: 'select_account' },
      },
    });
    expect(browser).toHaveBeenCalledWith(
      'https://example.supabase.co/auth/v1/authorize?provider=google',
      expectedRedirect,
    );
  });

  it('surfaces cancellation without attempting to exchange a session', async () => {
    const { service, auth } = createService();
    jest.spyOn(WebBrowser, 'openAuthSessionAsync').mockResolvedValue({
      type: WebBrowser.WebBrowserResultType.CANCEL,
    });

    await expect(service.signInWithGoogle()).rejects.toMatchObject({
      kind: 'invalidInput',
      detail: 'Google ile giriş iptal edildi.',
    });
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });
});
