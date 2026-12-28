import React, { createContext, useContext, useMemo } from 'react';
import { Platform } from 'react-native';
import {
  isSupabaseConfigured,
  loadAppEnvironment,
  usesMockServices,
  type AppEnvironment,
} from '../core/config/appEnvironment';
import {
  PrivacySafeLogger,
  type LoggingProtocol,
} from '../core/utilities/privacySafeLogger';
import {
  MockDreamAnalysisRepository,
  MockDreamRepository,
  MockStorageService,
  MockUserRepository,
} from '../data/repositories/mockRepositories';
import { LocalJsonContentRepository } from '../data/content/localJsonContentRepository';
import { getLocalDatabase } from '../data/persistence/sqliteDatabase';
import { SupabaseContentRepository } from '../data/repositories/supabaseContentRepository';
import { SQLiteDreamRepository } from '../data/repositories/sqliteDreamRepository';
import {
  SupabaseDreamAnalysisRepository,
  SupabaseDreamRepository,
  SupabaseUserRepository,
} from '../data/repositories/supabaseRepositories';
import type { ContentRepositoryProtocol } from '../domain/protocols/contentRepository';
import type {
  DreamAnalysisRepositoryProtocol,
  DreamRepositoryProtocol,
  StorageServiceProtocol,
  UserRepositoryProtocol,
} from '../domain/protocols/repositories';
import {
  DefaultDreamPromptBuilder,
  DreamAnalysisService,
  UnconfiguredDreamAnalysisProvider,
  type DreamAnalysisServiceProtocol,
} from '../services/ai/dreamAnalysisService';
import {
  NoOpAnalyticsService,
  type AnalyticsServiceProtocol,
} from '../services/analytics/analyticsService';
import {
  NoOpNotificationService,
  type NotificationServiceProtocol,
} from '../services/notifications/notificationService';
import {
  EntitlementService,
  PlaceholderSubscriptionService,
  type EntitlementServiceProtocol,
  type SubscriptionServiceProtocol,
} from '../services/subscription/subscriptionService';
import {
  MockAuthenticationService,
  SupabaseAuthenticationService,
  SupabaseStorageService,
  type AuthenticationServiceProtocol,
} from '../services/supabase/authAndStorageServices';
import {
  SupabaseClientProvider,
  type SupabaseClientProviding,
} from '../services/supabase/supabaseClientProvider';

export interface AppDependencies {
  environment: AppEnvironment;
  isSupabaseReady: boolean;
  isMockMode: boolean;
  logger: LoggingProtocol;
  supabaseProvider: SupabaseClientProviding;
  authService: AuthenticationServiceProtocol;
  dreamRepository: DreamRepositoryProtocol;
  dreamAnalysisRepository: DreamAnalysisRepositoryProtocol;
  userRepository: UserRepositoryProtocol;
  contentRepository: ContentRepositoryProtocol;
  storageService: StorageServiceProtocol;
  dreamAnalysisService: DreamAnalysisServiceProtocol;
  subscriptionService: SubscriptionServiceProtocol;
  entitlementService: EntitlementServiceProtocol;
  analyticsService: AnalyticsServiceProtocol;
  notificationService: NotificationServiceProtocol;
}

export function createDependencies(
  environment: AppEnvironment = loadAppEnvironment(),
): AppDependencies {
  const logger = new PrivacySafeLogger();
  const supabaseProvider = new SupabaseClientProvider(environment, logger);
  const mockMode = usesMockServices(environment);

  let authService: AuthenticationServiceProtocol;
  let dreamRepository: DreamRepositoryProtocol;
  let dreamAnalysisRepository: DreamAnalysisRepositoryProtocol;
  let userRepository: UserRepositoryProtocol;
  let contentRepository: ContentRepositoryProtocol;
  let storageService: StorageServiceProtocol;

  if (mockMode) {
    logger.info('Supabase not configured; starting in safe mock/local mode.', 'App');
    authService = new MockAuthenticationService();
    dreamRepository =
      Platform.OS === 'web'
        ? new MockDreamRepository()
        : new SQLiteDreamRepository(() => getLocalDatabase(logger));
    dreamAnalysisRepository = new MockDreamAnalysisRepository();
    userRepository = new MockUserRepository();
    contentRepository = new LocalJsonContentRepository();
    storageService = new MockStorageService();
  } else {
    authService = new SupabaseAuthenticationService(supabaseProvider, logger);
    dreamRepository = new SupabaseDreamRepository(supabaseProvider);
    dreamAnalysisRepository = new SupabaseDreamAnalysisRepository(supabaseProvider);
    userRepository = new SupabaseUserRepository(supabaseProvider);
    contentRepository = new SupabaseContentRepository(supabaseProvider);
    storageService = new SupabaseStorageService(supabaseProvider);
  }

  const dreamAnalysisService = new DreamAnalysisService(
    new UnconfiguredDreamAnalysisProvider(),
    new DefaultDreamPromptBuilder(),
    dreamAnalysisRepository,
  );
  const subscriptionService = new PlaceholderSubscriptionService();
  const entitlementService = new EntitlementService(subscriptionService);

  return {
    environment,
    isSupabaseReady: isSupabaseConfigured(environment),
    isMockMode: mockMode,
    logger,
    supabaseProvider,
    authService,
    dreamRepository,
    dreamAnalysisRepository,
    userRepository,
    contentRepository,
    storageService,
    dreamAnalysisService,
    subscriptionService,
    entitlementService,
    analyticsService: new NoOpAnalyticsService(),
    notificationService: new NoOpNotificationService(),
  };
}

const DependencyContext = createContext<AppDependencies | null>(null);

export function DependencyProvider({
  children,
  dependencies,
}: {
  children: React.ReactNode;
  dependencies?: AppDependencies;
}): React.JSX.Element {
  const value = useMemo(() => dependencies ?? createDependencies(), [dependencies]);
  return (
    <DependencyContext.Provider value={value}>{children}</DependencyContext.Provider>
  );
}

export function useDependencies(): AppDependencies {
  const ctx = useContext(DependencyContext);
  if (!ctx) {
    throw new Error('useDependencies must be used inside DependencyProvider.');
  }
  return ctx;
}
