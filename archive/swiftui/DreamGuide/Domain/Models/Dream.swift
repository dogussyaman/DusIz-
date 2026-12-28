import Foundation

struct Dream: Identifiable, Codable, Equatable, Sendable {
    let id: UUID
    let userId: UUID
    var title: String
    var content: String
    var createdAt: Date
    var mood: DreamMood?
    /// Derived from the `dream_favorites` table at the repository/mapper layer to avoid data drift.
    var isFavorite: Bool
}
