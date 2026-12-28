import Foundation

/// Pure mappers translating between backend snake_case DTOs and Domain models.
enum DomainMappers {
    static func toDomain(_ dto: UserProfileDTO) -> UserProfile {
        UserProfile(
            id: dto.id,
            displayName: dto.displayName,
            email: dto.email,
            avatarURL: dto.avatarURL.flatMap(URL.init(string:)),
            subscriptionTier: SubscriptionTier(rawValue: dto.subscriptionTier) ?? .free
        )
    }

    static func toDTO(_ model: UserProfile) -> UserProfileDTO {
        UserProfileDTO(
            id: model.id,
            displayName: model.displayName,
            email: model.email,
            avatarURL: model.avatarURL?.absoluteString,
            subscriptionTier: model.subscriptionTier.rawValue
        )
    }

    static func toDomain(_ dto: DreamDTO, isFavorite: Bool) -> Dream {
        Dream(
            id: dto.id,
            userId: dto.userId,
            title: dto.title,
            content: dto.content,
            createdAt: dto.createdAt,
            mood: dto.mood.flatMap(DreamMood.init(rawValue:)),
            isFavorite: isFavorite
        )
    }

    static func toDTO(_ model: Dream) -> DreamDTO {
        DreamDTO(
            id: model.id,
            userId: model.userId,
            title: model.title,
            content: model.content,
            mood: model.mood?.rawValue,
            createdAt: model.createdAt
        )
    }

    static func toDomain(_ dto: DreamAnalysisDTO) -> DreamAnalysis {
        DreamAnalysis(
            id: dto.id,
            dreamId: dto.dreamId,
            summary: dto.summary,
            interpretation: dto.interpretation,
            symbols: dto.symbols.map { DreamSymbol(id: $0.id, name: $0.name, explanation: $0.explanation) },
            emotionalThemes: dto.emotionalThemes,
            reflectionQuestions: dto.reflectionQuestions,
            disclaimer: dto.disclaimer.isEmpty ? AppConstants.Legal.interpretationDisclaimer : dto.disclaimer,
            createdAt: dto.createdAt
        )
    }

    static func toDomain(_ response: DreamAnalysisResponse, dreamId: UUID) -> DreamAnalysis {
        DreamAnalysis(
            id: UUID(),
            dreamId: dreamId,
            summary: response.summary,
            interpretation: response.interpretation,
            symbols: response.symbols.map {
                DreamSymbol(id: UUID(), name: $0.name, explanation: $0.explanation)
            },
            emotionalThemes: response.emotionalThemes,
            reflectionQuestions: response.reflectionQuestions,
            disclaimer: response.disclaimer.isEmpty ? AppConstants.Legal.interpretationDisclaimer : response.disclaimer,
            createdAt: Date()
        )
    }
}
