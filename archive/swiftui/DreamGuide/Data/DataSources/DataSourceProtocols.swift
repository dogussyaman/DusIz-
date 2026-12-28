import Foundation

/// Boundary for future remote data source operations (Supabase Edge Functions / PostgREST).
protocol RemoteDataSourceProtocol: Sendable {
    var isAvailable: Bool { get }
}

/// Boundary for future local caching (SwiftData) without coupling Domain to Apple frameworks.
protocol LocalDreamCacheProtocol: Sendable {
    func loadCachedDreams() async throws -> [Dream]
    func replaceCachedDreams(_ dreams: [Dream]) async throws
    func clearCache() async throws
}
