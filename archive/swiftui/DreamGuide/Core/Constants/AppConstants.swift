import Foundation

/// Single source of truth for application-wide non-UI constants.
enum AppConstants {
    /// Centralized branding constants to make future rebranding straightforward.
    enum Brand {
        /// Temporary working title used until the final trademarked brand name is chosen.
        static let defaultDisplayName = "Rüya Rehberi"
        static let codeName = "DreamGuide"
    }

    /// Standard disclosure required whenever symbolic dream interpretations are displayed.
    /// Computed property so runtime locale changes always return the localized text.
    enum Legal {
        static var interpretationDisclaimer: String {
            String(
                localized: "disclaimer.symbolicInterpretation",
                defaultValue: """
                    Bu yorum sembolik ve öznel bir bakış açısı sunar; kesin gerçek, kehanet, \
                    tıbbi veya psikolojik teşhis niteliği taşımaz.
                    """
            )
        }
    }

    /// Database table names matching the documented PostgreSQL schema draft.
    enum Tables {
        static let profiles = "profiles"
        static let dreams = "dreams"
        static let dreamAnalyses = "dream_analyses"
        static let dreamFavorites = "dream_favorites"
        static let subscriptions = "subscriptions"
    }

    /// Validation limits kept outside views to avoid magic numbers.
    enum Validation {
        static let minDreamTitleLength = 2
        static let maxDreamTitleLength = 120
        static let minDreamContentLength = 10
        static let maxDreamContentLength = 5_000
    }
}
