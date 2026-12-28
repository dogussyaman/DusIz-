import XCTest
@testable import DreamGuide

final class CoreArchitectureTests: XCTestCase {
    @MainActor
    func testAppCoordinatorNavigatesAndPopsIndependentlyPerTab() {
        let coordinator = AppCoordinator()
        coordinator.navigate(to: .favorites, in: .home)
        coordinator.navigate(to: .settings, in: .profile)

        XCTAssertEqual(coordinator.selectedTab, .profile)
        XCTAssertEqual(coordinator.homePath.count, 1)
        XCTAssertEqual(coordinator.profilePath.count, 1)

        coordinator.popToRoot(for: .home)
        XCTAssertEqual(coordinator.homePath.count, 0)
        XCTAssertEqual(coordinator.profilePath.count, 1)
    }

    @MainActor
    func testAppCoordinatorPresentsAndDismissesModals() {
        let coordinator = AppCoordinator()
        coordinator.present(sheet: .subscription)
        XCTAssertEqual(coordinator.presentedSheet?.id, "subscription")

        coordinator.dismissModal()
        XCTAssertNil(coordinator.presentedSheet)
        XCTAssertNil(coordinator.presentedFullScreenCover)
    }

    @MainActor
    func testDependencyContainerUsesMockRepositoriesWhenUnconfigured() {
        let container = DependencyContainer(environment: .preview)
        XCTAssertFalse(container.supabaseProvider.isConfigured)
        XCTAssertTrue(container.environment.usesMockServices)
        XCTAssertTrue(container.authService is MockAuthenticationService)
        XCTAssertTrue(container.dreamRepository is MockDreamRepository)
    }

    func testProductionEnvironmentRejectsInsecureHTTP() {
        let env = AppEnvironment(
            kind: .production,
            brandDisplayName: AppConstants.Brand.defaultDisplayName,
            supabaseURL: URL(string: "http://project.supabase.co"),
            supabaseAnonKey: "public-anon-value"
        )

        XCTAssertFalse(env.isSupabaseConfigured)
        XCTAssertTrue(env.usesMockServices)
    }

    func testUserProfileAndAnalysisDTOMappers() {
        let userId = UUID()
        let profileDTO = UserProfileDTO(
            id: userId,
            displayName: "Deneme",
            email: nil,
            avatarURL: "https://example.com/avatar.png",
            subscriptionTier: SubscriptionTier.free.rawValue
        )
        let profile = DomainMappers.toDomain(profileDTO)
        XCTAssertEqual(profile.id, userId)
        XCTAssertEqual(profile.subscriptionTier, .free)
        XCTAssertEqual(profile.avatarURL?.absoluteString, "https://example.com/avatar.png")

        let analysisDTO = DreamAnalysisDTO(
            id: UUID(),
            dreamId: UUID(),
            summary: "Özet",
            interpretation: "Yorum",
            symbols: [DreamSymbolDTO(id: UUID(), name: "Ay", explanation: "Açıklama")],
            emotionalThemes: ["Huzur"],
            reflectionQuestions: ["Soru?"],
            disclaimer: "",
            createdAt: Date(timeIntervalSince1970: 1_735_000_000)
        )
        let analysis = DomainMappers.toDomain(analysisDTO)
        XCTAssertEqual(analysis.symbols.count, 1)
        XCTAssertFalse(analysis.disclaimer.isEmpty)
    }

    func testMockUserRepositorySaveAndFetch() async throws {
        let repo = MockUserRepository()
        let profile = UserProfile(
            id: UUID(),
            displayName: "Test",
            email: nil,
            avatarURL: nil,
            subscriptionTier: .free
        )
        _ = try await repo.updateProfile(profile)
        let fetched = try await repo.fetchProfile(userId: profile.id)
        XCTAssertEqual(fetched, profile)
    }

    func testDefaultDreamPromptBuilderUsesProvidedLocale() {
        let builder = DefaultDreamPromptBuilder()
        let payload = builder.buildPayload(for: PreviewFixtures.sampleDream, locale: Locale(identifier: "en_US"))
        XCTAssertEqual(payload.localeIdentifier, "en_US")
        XCTAssertEqual(payload.promptTemplateVersion, DefaultDreamPromptBuilder.currentTemplateVersion)
        XCTAssertEqual(payload.mood, DreamMood.calm.rawValue)
    }

    func testPlaceholderSessionStoreRoundTrip() throws {
        let store = PlaceholderSessionStore()
        try store.save(value: "dummy-token", for: "session")
        XCTAssertEqual(try store.read(for: "session"), "dummy-token")
        try store.delete(for: "session")
        XCTAssertNil(try store.read(for: "session"))
    }
}
