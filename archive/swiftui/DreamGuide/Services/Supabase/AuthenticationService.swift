import Foundation

protocol AuthenticationServiceProtocol: Sendable {
    func currentUser() async -> UserProfile?
    func signIn(email: String, password: String) async throws -> UserProfile
    func signUp(email: String, password: String, displayName: String?) async throws -> UserProfile
    func signOut() async throws
}

/// Unconfigured / mock authentication service for development mode.
struct MockAuthenticationService: AuthenticationServiceProtocol {
    func currentUser() async -> UserProfile? {
        nil
    }

    func signIn(email: String, password: String) async throws -> UserProfile {
        throw AppError.notConfigured(service: "Kimlik Doğrulama")
    }

    func signUp(email: String, password: String, displayName: String?) async throws -> UserProfile {
        throw AppError.notConfigured(service: "Kimlik Doğrulama")
    }

    func signOut() async throws {
        throw AppError.notConfigured(service: "Kimlik Doğrulama")
    }
}

/// Skeleton Supabase Authentication service to be wired in a future phase.
final class SupabaseAuthenticationService: AuthenticationServiceProtocol, Sendable {
    private let clientProvider: SupabaseClientProviding
    private let logger: LoggingProtocol

    init(clientProvider: SupabaseClientProviding, logger: LoggingProtocol) {
        self.clientProvider = clientProvider
        self.logger = logger
    }

    func currentUser() async -> UserProfile? {
        guard clientProvider.isConfigured else { return nil }
        logger.info("Supabase auth session check requested (skeleton).", category: .supabase)
        return nil
    }

    func signIn(email: String, password: String) async throws -> UserProfile {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Giriş Yapma (Supabase Auth)")
    }

    func signUp(email: String, password: String, displayName: String?) async throws -> UserProfile {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Kayıt Olma (Supabase Auth)")
    }

    func signOut() async throws {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Çıkış Yapma (Supabase Auth)")
    }
}
