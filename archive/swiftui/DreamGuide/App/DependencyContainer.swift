import Foundation

/// Composition root providing protocol-backed repositories and services across the app.
@MainActor
final class DependencyContainer: ObservableObject {
    let environment: AppEnvironment
    let logger: LoggingProtocol
    let supabaseProvider: SupabaseClientProviding

    let authService: AuthenticationServiceProtocol
    let dreamRepository: DreamRepositoryProtocol
    let dreamAnalysisRepository: DreamAnalysisRepositoryProtocol
    let userRepository: UserRepositoryProtocol
    let storageService: StorageServiceProtocol

    let dreamAnalysisService: DreamAnalysisServiceProtocol
    let subscriptionService: SubscriptionServiceProtocol
    let entitlementService: EntitlementServiceProtocol
    let analyticsService: AnalyticsServiceProtocol
    let notificationService: NotificationServiceProtocol

    init(environment: AppEnvironment) {
        self.environment = environment
        let logger = PrivacySafeLogger()
        self.logger = logger

        let supabaseProvider = SupabaseClientProvider(environment: environment, logger: logger)
        self.supabaseProvider = supabaseProvider

        if environment.usesMockServices {
            logger.info("Supabase not configured; starting in safe mock mode.", category: .app)
            self.authService = MockAuthenticationService()
            self.dreamRepository = MockDreamRepository()
            self.dreamAnalysisRepository = MockDreamAnalysisRepository()
            self.userRepository = MockUserRepository()
            self.storageService = MockStorageService()
        } else {
            self.authService = SupabaseAuthenticationService(clientProvider: supabaseProvider, logger: logger)
            self.dreamRepository = SupabaseDreamRepository(clientProvider: supabaseProvider)
            self.dreamAnalysisRepository = SupabaseDreamAnalysisRepository(clientProvider: supabaseProvider)
            self.userRepository = SupabaseUserRepository(clientProvider: supabaseProvider)
            self.storageService = SupabaseStorageService(clientProvider: supabaseProvider)
        }

        let promptBuilder = DefaultDreamPromptBuilder()
        let analysisProvider: DreamAnalysisProviderProtocol = UnconfiguredDreamAnalysisProvider()
        self.dreamAnalysisService = DreamAnalysisService(
            provider: analysisProvider,
            promptBuilder: promptBuilder,
            repository: dreamAnalysisRepository
        )

        self.subscriptionService = PlaceholderSubscriptionService()
        self.entitlementService = EntitlementService(subscriptionService: subscriptionService)
        self.analyticsService = NoOpAnalyticsService()
        self.notificationService = NoOpNotificationService()
    }

    static var preview: DependencyContainer {
        DependencyContainer(environment: .preview)
    }
}
