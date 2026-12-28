import Foundation

/// Skeleton Supabase repositories waiting for schema deployment and backend integration.
/// Never executes live requests until the client is explicitly configured in a later phase.
final class SupabaseDreamRepository: DreamRepositoryProtocol, Sendable {
    private let clientProvider: SupabaseClientProviding

    init(clientProvider: SupabaseClientProviding) {
        self.clientProvider = clientProvider
    }

    func fetchDreams(for userId: UUID) async throws -> [Dream] {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Rüya listeleme (Supabase)")
    }

    func fetchDream(id: UUID) async throws -> Dream {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Rüya detayı (Supabase)")
    }

    func saveDream(_ dream: Dream) async throws -> Dream {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Rüya kaydetme (Supabase)")
    }

    func deleteDream(id: UUID) async throws {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Rüya silme (Supabase)")
    }

    func setFavorite(dreamId: UUID, userId: UUID, isFavorite: Bool) async throws {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Favori güncelleme (Supabase)")
    }

    func fetchFavorites(for userId: UUID) async throws -> [Dream] {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Favori listesi (Supabase)")
    }
}

final class SupabaseDreamAnalysisRepository: DreamAnalysisRepositoryProtocol, Sendable {
    private let clientProvider: SupabaseClientProviding

    init(clientProvider: SupabaseClientProviding) {
        self.clientProvider = clientProvider
    }

    func fetchAnalysis(for dreamId: UUID) async throws -> DreamAnalysis? {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Rüya analizi getirme (Supabase)")
    }

    func saveAnalysis(_ analysis: DreamAnalysis) async throws -> DreamAnalysis {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Rüya analizi kaydetme (Supabase)")
    }
}

final class SupabaseUserRepository: UserRepositoryProtocol, Sendable {
    private let clientProvider: SupabaseClientProviding

    init(clientProvider: SupabaseClientProviding) {
        self.clientProvider = clientProvider
    }

    func fetchProfile(userId: UUID) async throws -> UserProfile {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Profil getirme (Supabase)")
    }

    func updateProfile(_ profile: UserProfile) async throws -> UserProfile {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Profil güncelleme (Supabase)")
    }
}
