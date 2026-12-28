import Foundation

protocol DreamRepositoryProtocol: Sendable {
    func fetchDreams(for userId: UUID) async throws -> [Dream]
    func fetchDream(id: UUID) async throws -> Dream
    func saveDream(_ dream: Dream) async throws -> Dream
    func deleteDream(id: UUID) async throws
    func setFavorite(dreamId: UUID, userId: UUID, isFavorite: Bool) async throws
    func fetchFavorites(for userId: UUID) async throws -> [Dream]
}

protocol DreamAnalysisRepositoryProtocol: Sendable {
    func fetchAnalysis(for dreamId: UUID) async throws -> DreamAnalysis?
    func saveAnalysis(_ analysis: DreamAnalysis) async throws -> DreamAnalysis
}

protocol UserRepositoryProtocol: Sendable {
    func fetchProfile(userId: UUID) async throws -> UserProfile
    func updateProfile(_ profile: UserProfile) async throws -> UserProfile
}

protocol StorageServiceProtocol: Sendable {
    func uploadAvatar(data: Data, userId: UUID) async throws -> URL
    func deleteAvatar(userId: UUID) async throws
}
