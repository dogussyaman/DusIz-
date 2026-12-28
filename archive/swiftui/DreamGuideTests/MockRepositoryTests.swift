import XCTest
@testable import DreamGuide

final class MockRepositoryTests: XCTestCase {
    func testSaveFetchAndFavoriteDreamInMockRepository() async throws {
        let userId = UUID()
        let dream = Dream(
            id: UUID(),
            userId: userId,
            title: "Yıldızlı Gökyüzü",
            content: "Birim testi için örnek rüya metni.",
            createdAt: Date(),
            mood: .calm,
            isFavorite: false
        )

        let repo = MockDreamRepository()
        _ = try await repo.saveDream(dream)

        var fetched = try await repo.fetchDreams(for: userId)
        XCTAssertEqual(fetched.count, 1)
        XCTAssertFalse(fetched[0].isFavorite)

        try await repo.setFavorite(dreamId: dream.id, userId: userId, isFavorite: true)
        fetched = try await repo.fetchFavorites(for: userId)
        XCTAssertEqual(fetched.count, 1)
        XCTAssertTrue(fetched[0].isFavorite)

        try await repo.deleteDream(id: dream.id)
        let afterDelete = try await repo.fetchDreams(for: userId)
        XCTAssertTrue(afterDelete.isEmpty)
    }

    func testUnconfiguredDreamAnalysisServiceThrowsNotConfigured() async {
        let service = DreamAnalysisService(
            provider: UnconfiguredDreamAnalysisProvider(),
            promptBuilder: DefaultDreamPromptBuilder(),
            repository: MockDreamAnalysisRepository()
        )

        do {
            _ = try await service.analyze(dream: PreviewFixtures.sampleDream)
            XCTFail("Expected AppError.notConfigured")
        } catch let error as AppError {
            XCTAssertEqual(error, .notConfigured(service: "Yapay Zekâ Rüya Analizi Backend"))
        } catch {
            XCTFail("Unexpected error type: \(error)")
        }
    }

    func testEntitlementServiceDefaultsToFree() async {
        let service = EntitlementService(subscriptionService: PlaceholderSubscriptionService())
        let status = await service.refreshEntitlement()
        let hasPremium = await service.canAccessPremiumFeatures()

        XCTAssertEqual(status.tier, .free)
        XCTAssertFalse(hasPremium)
    }
}
