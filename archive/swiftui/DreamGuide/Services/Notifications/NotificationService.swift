import Foundation

/// Notification abstraction for future optional dream-journaling reminders.
protocol NotificationServiceProtocol: Sendable {
    func requestAuthorization() async throws -> Bool
    func cancelAllReminders() async
}

struct NoOpNotificationService: NotificationServiceProtocol {
    func requestAuthorization() async throws -> Bool {
        false
    }

    func cancelAllReminders() async {
        // Intentionally no-op during foundation phase.
    }
}
