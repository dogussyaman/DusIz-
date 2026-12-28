import Foundation

struct UserProfile: Identifiable, Codable, Equatable, Sendable {
    let id: UUID
    var displayName: String?
    var email: String?
    var avatarURL: URL?
    var subscriptionTier: SubscriptionTier
}
