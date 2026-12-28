import Foundation

/// Runtime environment descriptor that determines whether remote services can be configured.
enum AppEnvironmentKind: String, Equatable {
    case development
    case staging
    case production
}

/// Centralized configuration loaded safely from Info.plist / xcconfig without crashing on missing values.
struct AppEnvironment: Equatable {
    let kind: AppEnvironmentKind
    let brandDisplayName: String
    let supabaseURL: URL?
    let supabaseAnonKey: String?

    /// True only when a valid URL (HTTPS required in production) and non-placeholder key exist.
    var isSupabaseConfigured: Bool {
        let allowedSchemes = kind == .production ? ["https"] : ["http", "https"]
        guard let url = supabaseURL,
              let scheme = url.scheme,
              allowedSchemes.contains(scheme.lowercased()),
              let host = url.host,
              !host.isEmpty,
              let key = supabaseAnonKey?.trimmingCharacters(in: .whitespacesAndNewlines),
              !key.isEmpty,
              !key.hasPrefix("$("),
              !key.contains("PLACEHOLDER") else {
            return false
        }
        return true
    }

    /// True when the application runs in mock/offline development mode.
    var usesMockServices: Bool {
        !isSupabaseConfigured
    }

    static func current(bundle: Bundle = .main) -> AppEnvironment {
        let info = bundle.infoDictionary ?? [:]

        let rawEnvironment = (info["APP_ENVIRONMENT"] as? String)?
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .lowercased() ?? "development"

        let kind = AppEnvironmentKind(rawValue: rawEnvironment) ?? .development

        let rawBrand = (info["BRAND_PRODUCT_NAME"] as? String)?
            .trimmingCharacters(in: .whitespacesAndNewlines)
        let brandDisplayName: String
        if let rawBrand, !rawBrand.isEmpty, !rawBrand.hasPrefix("$(") {
            brandDisplayName = rawBrand
        } else {
            brandDisplayName = AppConstants.Brand.defaultDisplayName
        }

        let rawURL = (info["SUPABASE_URL"] as? String)?
            .trimmingCharacters(in: .whitespacesAndNewlines)
        let parsedURL: URL?
        if let rawURL, !rawURL.isEmpty, !rawURL.hasPrefix("$(") {
            parsedURL = URL(string: rawURL)
        } else {
            parsedURL = nil
        }

        let rawKey = (info["SUPABASE_ANON_KEY"] as? String)?
            .trimmingCharacters(in: .whitespacesAndNewlines)
        let validKey: String?
        if let rawKey, !rawKey.isEmpty, !rawKey.hasPrefix("$(") {
            validKey = rawKey
        } else {
            validKey = nil
        }

        return AppEnvironment(
            kind: kind,
            brandDisplayName: brandDisplayName,
            supabaseURL: parsedURL,
            supabaseAnonKey: validKey
        )
    }

    static let preview = AppEnvironment(
        kind: .development,
        brandDisplayName: AppConstants.Brand.defaultDisplayName,
        supabaseURL: nil,
        supabaseAnonKey: nil
    )
}
