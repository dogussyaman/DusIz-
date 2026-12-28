import Foundation

/// Boundary for securely storing sensitive session metadata (Keychain in production).
protocol SecureSessionStoreProtocol: Sendable {
    func save(value: String, for key: String) throws
    func read(for key: String) throws -> String?
    func delete(for key: String) throws
}

/// In-memory no-op store used during initial scaffolding and tests.
final class PlaceholderSessionStore: SecureSessionStoreProtocol, @unchecked Sendable {
    private var storage: [String: String] = [:]
    private let lock = NSLock()

    func save(value: String, for key: String) throws {
        lock.withLock { storage[key] = value }
    }

    func read(for key: String) throws -> String? {
        lock.withLock { storage[key] }
    }

    func delete(for key: String) throws {
        lock.withLock { storage.removeValue(forKey: key) }
    }
}
