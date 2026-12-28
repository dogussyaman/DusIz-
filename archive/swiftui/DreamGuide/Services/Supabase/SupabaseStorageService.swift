import Foundation

/// Skeleton Supabase Storage service for user avatar assets.
final class SupabaseStorageService: StorageServiceProtocol, Sendable {
    private let clientProvider: SupabaseClientProviding

    init(clientProvider: SupabaseClientProviding) {
        self.clientProvider = clientProvider
    }

    func uploadAvatar(data: Data, userId: UUID) async throws -> URL {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Profil fotoğrafı yükleme (Supabase Storage)")
    }

    func deleteAvatar(userId: UUID) async throws {
        _ = try clientProvider.requireClient()
        throw AppError.featureNotImplemented(feature: "Profil fotoğrafı silme (Supabase Storage)")
    }
}
