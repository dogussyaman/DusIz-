import Foundation

/// Privacy-respecting analytics event names (never include dream content or PII).
enum AnalyticsEvent: String, Sendable {
    case screenViewed = "screen_viewed"
    case dreamEntryStarted = "dream_entry_started"
    case dictionaryOpened = "dictionary_opened"
}

protocol AnalyticsServiceProtocol: Sendable {
    func track(_ event: AnalyticsEvent, metadata: [String: String])
}

struct NoOpAnalyticsService: AnalyticsServiceProtocol {
    func track(_ event: AnalyticsEvent, metadata: [String: String] = [:]) {
        // Intentionally disabled until an analytics provider and consent flow are approved.
    }
}
