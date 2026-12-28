import Foundation

/// Centralized, user-safe application error definitions.
/// Error messages never expose private user data, dream contents, or internal credentials.
enum AppError: LocalizedError, Equatable {
    case notConfigured(service: String)
    case featureNotImplemented(feature: String)
    case unauthorized
    case networkUnavailable
    case invalidInput(reason: String)
    case notFound
    case decodingFailed
    case serverError(code: Int?)
    case subscriptionUnavailable
    case unknown

    var errorDescription: String? {
        switch self {
        case .notConfigured(let service):
            String(
                format: String(localized: "error.notConfigured"),
                locale: .current,
                service
            )
        case .featureNotImplemented(let feature):
            String(
                format: String(localized: "error.featureNotImplemented"),
                locale: .current,
                feature
            )
        case .unauthorized:
            String(localized: "error.unauthorized")
        case .networkUnavailable:
            String(localized: "error.networkUnavailable")
        case .invalidInput(let reason):
            reason
        case .notFound:
            String(localized: "error.notFound")
        case .decodingFailed:
            String(localized: "error.decodingFailed")
        case .serverError:
            String(localized: "error.serverError")
        case .subscriptionUnavailable:
            String(localized: "error.subscriptionUnavailable")
        case .unknown:
            String(localized: "error.unknown")
        }
    }
}
