import XCTest
@testable import DreamGuide

final class DomainAndMapperTests: XCTestCase {
    func testDreamDTOMappingPreservesMoodAndFavoriteFlag() {
        let now = Date(timeIntervalSince1970: 1_735_000_000)
        let dto = DreamDTO(
            id: UUID(),
            userId: UUID(),
            title: "Gece Yolculuğu",
            content: "Test içeriği",
            mood: DreamMood.mysterious.rawValue,
            createdAt: now
        )

        let model = DomainMappers.toDomain(dto, isFavorite: true)

        XCTAssertEqual(model.mood, .mysterious)
        XCTAssertTrue(model.isFavorite)
        XCTAssertEqual(model.createdAt, now)
    }

    func testAnalysisResponseMappingAppliesFallbackDisclaimer() {
        let response = DreamAnalysisResponse(
            summary: "Özet",
            symbols: [DreamSymbolPayload(name: "Anahtar", explanation: "Açıklama")],
            emotionalThemes: ["Merak"],
            interpretation: "Sembolik yorum",
            reflectionQuestions: ["Bu sembol size neyi hatırlatıyor?"],
            disclaimer: ""
        )

        let analysis = DomainMappers.toDomain(response, dreamId: UUID())

        XCTAssertEqual(analysis.emotionalThemes, ["Merak"])
        XCTAssertEqual(analysis.reflectionQuestions.count, 1)
        XCTAssertFalse(analysis.disclaimer.isEmpty)
        XCTAssertEqual(analysis.disclaimer, AppConstants.Legal.interpretationDisclaimer)
    }

    func testEntitlementRequiresServerVerificationForPremiumAccess() {
        let localOnly = EntitlementStatus(
            tier: .premium,
            isActive: true,
            expiresAt: nil,
            verificationSource: .localPlaceholder,
            lastVerifiedAt: Date()
        )
        let serverVerified = EntitlementStatus(
            tier: .premium,
            isActive: true,
            expiresAt: nil,
            verificationSource: .serverVerified,
            lastVerifiedAt: Date()
        )

        XCTAssertFalse(localOnly.hasPremiumAccess)
        XCTAssertTrue(serverVerified.hasPremiumAccess)
    }
}
