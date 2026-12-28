import Foundation

/// Unpersisted dream entry payload captured in the DreamEntry feature.
struct DreamDraft: Equatable, Sendable {
    var title: String
    var content: String
    var mood: DreamMood?

    init(title: String = "", content: String = "", mood: DreamMood? = nil) {
        self.title = title
        self.content = content
        self.mood = mood
    }
}

/// Placeholder model for future Dream Dictionary entries.
struct DictionaryEntry: Identifiable, Codable, Equatable, Sendable {
    let id: UUID
    let term: String
    let shortDescription: String
}
