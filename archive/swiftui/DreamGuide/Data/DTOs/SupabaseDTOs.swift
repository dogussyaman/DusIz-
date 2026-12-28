import Foundation

/// Snake-case DTO matching the planned `profiles` PostgreSQL table.
struct UserProfileDTO: Codable, Equatable, Sendable {
    let id: UUID
    let displayName: String?
    let email: String?
    let avatarURL: String?
    let subscriptionTier: String

    enum CodingKeys: String, CodingKey {
        case id
        case displayName = "display_name"
        case email
        case avatarURL = "avatar_url"
        case subscriptionTier = "subscription_tier"
    }
}

/// Snake-case DTO matching the planned `dreams` PostgreSQL table.
struct DreamDTO: Codable, Equatable, Sendable {
    let id: UUID
    let userId: UUID
    let title: String
    let content: String
    let mood: String?
    let createdAt: Date

    enum CodingKeys: String, CodingKey {
        case id
        case userId = "user_id"
        case title
        case content
        case mood
        case createdAt = "created_at"
    }
}

/// Snake-case DTO matching the planned `dream_analyses` PostgreSQL table.
struct DreamAnalysisDTO: Codable, Equatable, Sendable {
    let id: UUID
    let dreamId: UUID
    let summary: String
    let interpretation: String
    let symbols: [DreamSymbolDTO]
    let emotionalThemes: [String]
    let reflectionQuestions: [String]
    let disclaimer: String
    let createdAt: Date

    enum CodingKeys: String, CodingKey {
        case id
        case dreamId = "dream_id"
        case summary
        case interpretation
        case symbols
        case emotionalThemes = "emotional_themes"
        case reflectionQuestions = "reflection_questions"
        case disclaimer
        case createdAt = "created_at"
    }
}

struct DreamSymbolDTO: Codable, Equatable, Sendable {
    let id: UUID
    let name: String
    let explanation: String
}
