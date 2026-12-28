import Foundation

/// Sample data used strictly for SwiftUI Previews and unit tests.
/// Never represents real user data.
enum PreviewFixtures {
    static let sampleUserId = UUID(uuidString: "00000000-0000-0000-0000-000000000001") ?? UUID()
    static let sampleDreamId = UUID(uuidString: "00000000-0000-0000-0000-000000000010") ?? UUID()

    static let sampleUser = UserProfile(
        id: sampleUserId,
        displayName: "Örnek Kullanıcı",
        email: nil,
        avatarURL: nil,
        subscriptionTier: .free
    )

    static let sampleDream = Dream(
        id: sampleDreamId,
        userId: sampleUserId,
        title: "Sessiz Denizde Fener",
        content: "Önizleme amaçlı örnek rüya metni.",
        createdAt: Date(timeIntervalSince1970: 1_735_000_000),
        mood: .calm,
        isFavorite: false
    )

    static let sampleSymbols: [DreamSymbol] = [
        DreamSymbol(
            id: UUID(uuidString: "00000000-0000-0000-0000-000000000101") ?? UUID(),
            name: "Deniz",
            explanation: "Önizleme sembol açıklaması."
        ),
        DreamSymbol(
            id: UUID(uuidString: "00000000-0000-0000-0000-000000000102") ?? UUID(),
            name: "Fener",
            explanation: "Önizleme sembol açıklaması."
        )
    ]

    static let sampleAnalysis = DreamAnalysis(
        id: UUID(uuidString: "00000000-0000-0000-0000-000000000201") ?? UUID(),
        dreamId: sampleDreamId,
        summary: "Önizleme amaçlı yapılandırılmış analiz özeti.",
        interpretation: "Gerçek AI yorumu henüz entegre edilmemiştir; bu alan yalnızca arayüz önizlemesi içindir.",
        symbols: sampleSymbols,
        emotionalThemes: ["Merak", "Huzur"],
        reflectionQuestions: ["Bu sembol şu anki yaşamınızda neyi çağrıştırıyor?"],
        disclaimer: AppConstants.Legal.interpretationDisclaimer,
        createdAt: Date(timeIntervalSince1970: 1_735_000_000)
    )
}
