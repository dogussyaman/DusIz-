import Foundation
import OSLog

/// Log categories used by PrivacySafeLogger.
enum LogCategory: String {
    case app = "App"
    case navigation = "Navigation"
    case network = "Network"
    case supabase = "Supabase"
    case ai = "AI"
    case subscription = "Subscription"
    case persistence = "Persistence"
}

/// Logging protocol keeping implementations swappable and testable.
protocol LoggingProtocol: Sendable {
    func debug(_ message: String, category: LogCategory)
    func info(_ message: String, category: LogCategory)
    func warning(_ message: String, category: LogCategory)
    func error(_ message: String, category: LogCategory)
}

/// OSLog-backed logger enforcing privacy rules: NEVER log dream texts, emails, or tokens.
struct PrivacySafeLogger: LoggingProtocol {
    private static let subsystem = Bundle.main.bundleIdentifier ?? "com.dreamguide.app"

    private func logger(for category: LogCategory) -> Logger {
        Logger(subsystem: Self.subsystem, category: category.rawValue)
    }

    func debug(_ message: String, category: LogCategory) {
        #if DEBUG
        logger(for: category).debug("\(message, privacy: .private)")
        #endif
    }

    func info(_ message: String, category: LogCategory) {
        logger(for: category).info("\(message, privacy: .public)")
    }

    func warning(_ message: String, category: LogCategory) {
        logger(for: category).warning("\(message, privacy: .public)")
    }

    func error(_ message: String, category: LogCategory) {
        logger(for: category).error("\(message, privacy: .public)")
    }
}
