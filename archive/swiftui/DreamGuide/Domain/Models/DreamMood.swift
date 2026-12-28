import Foundation

/// Type-safe mood tag associated with a recorded dream.
enum DreamMood: String, Codable, CaseIterable, Identifiable, Sendable {
    case calm
    case curious
    case joyful
    case anxious
    case mysterious
    case reflective
    case unsettling

    var id: String { rawValue }

    var displayTitle: String {
        switch self {
        case .calm: String(localized: "mood.calm")
        case .curious: String(localized: "mood.curious")
        case .joyful: String(localized: "mood.joyful")
        case .anxious: String(localized: "mood.anxious")
        case .mysterious: String(localized: "mood.mysterious")
        case .reflective: String(localized: "mood.reflective")
        case .unsettling: String(localized: "mood.unsettling")
        }
    }
}
