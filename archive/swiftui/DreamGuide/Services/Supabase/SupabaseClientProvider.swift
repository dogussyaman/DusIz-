import Foundation
import Supabase

/// Abstraction enabling tests and previews without a live Supabase connection.
protocol SupabaseClientProviding: Sendable {
    var isConfigured: Bool { get }
    func requireClient() throws -> SupabaseClient
}

/// Manages lazy creation of the Supabase client.
/// Never crashes when URL or public anon/publishable key is missing or still a placeholder.
final class SupabaseClientProvider: SupabaseClientProviding, @unchecked Sendable {
    private let client: SupabaseClient?

    var isConfigured: Bool {
        client != nil
    }

    init(environment: AppEnvironment, logger: LoggingProtocol) {
        guard environment.isSupabaseConfigured,
              let url = environment.supabaseURL,
              let key = environment.supabaseAnonKey else {
            self.client = nil
            logger.info("Supabase client left uninitialized (missing credentials).", category: .supabase)
            return
        }

        self.client = SupabaseClient(supabaseURL: url, supabaseKey: key)
        logger.info("Supabase client configured successfully.", category: .supabase)
    }

    func requireClient() throws -> SupabaseClient {
        guard let client else {
            throw AppError.notConfigured(service: "Supabase")
        }
        return client
    }
}
