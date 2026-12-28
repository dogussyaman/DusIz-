import Foundation

/// Primary bottom tab destinations for the application shell.
enum AppTab: String, CaseIterable, Identifiable {
    case home
    case dreamEntry
    case dreamHistory
    case profile

    var id: String { rawValue }

    var titleKey: String {
        switch self {
        case .home: "tab.home"
        case .dreamEntry: "tab.dreamEntry"
        case .dreamHistory: "tab.dreamHistory"
        case .profile: "tab.profile"
        }
    }

    var systemImage: String {
        switch self {
        case .home: "sparkles"
        case .dreamEntry: "moon.stars"
        case .dreamHistory: "book.closed"
        case .profile: "person.circle"
        }
    }
}

/// Push navigation routes supported within NavigationStack containers.
enum AppRoute: Hashable {
    /// Reserved for a dedicated dream journal entry detail view in a future phase.
    case dreamDetail(dreamId: UUID)
    case dreamAnalysis(dreamId: UUID)
    case dreamDictionary
    case favorites
    case settings
    case subscription
}

/// Sheet modal destinations.
enum AppSheet: Identifiable {
    case authentication
    case subscription
    case dreamEntryQuick

    var id: String {
        switch self {
        case .authentication: "authentication"
        case .subscription: "subscription"
        case .dreamEntryQuick: "dreamEntryQuick"
        }
    }
}

/// Full-screen cover modal destinations.
enum AppFullScreenCover: Identifiable {
    case onboarding

    var id: String {
        switch self {
        case .onboarding: "onboarding"
        }
    }
}
