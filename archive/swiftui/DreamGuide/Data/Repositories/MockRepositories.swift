import Foundation

/// Development/preview repository holding empty or explicitly provided in-memory fixtures.
/// Does not fabricate real user data or pretend backend persistence succeeded.
actor MockDreamRepository: DreamRepositoryProtocol {
    private var dreams: [Dream]
    private var favoriteIds: Set<UUID>

    init(initialDreams: [Dream] = []) {
        self.dreams = initialDreams
        self.favoriteIds = Set(initialDreams.filter(\.isFavorite).map(\.id))
    }

    func fetchDreams(for userId: UUID) async throws -> [Dream] {
        dreams
            .filter { $0.userId == userId }
            .map { dream in
                var copy = dream
                copy.isFavorite = favoriteIds.contains(dream.id)
                return copy
            }
            .sorted { $0.createdAt > $1.createdAt }
    }

    func fetchDream(id: UUID) async throws -> Dream {
        guard var dream = dreams.first(where: { $0.id == id }) else {
            throw AppError.notFound
        }
        dream.isFavorite = favoriteIds.contains(id)
        return dream
    }

    func saveDream(_ dream: Dream) async throws -> Dream {
        if let index = dreams.firstIndex(where: { $0.id == dream.id }) {
            dreams[index] = dream
        } else {
            dreams.append(dream)
        }
        if dream.isFavorite {
            favoriteIds.insert(dream.id)
        } else {
            favoriteIds.remove(dream.id)
        }
        return dream
    }

    func deleteDream(id: UUID) async throws {
        dreams.removeAll { $0.id == id }
        favoriteIds.remove(id)
    }

    func setFavorite(dreamId: UUID, userId: UUID, isFavorite: Bool) async throws {
        guard dreams.contains(where: { $0.id == dreamId && $0.userId == userId }) else {
            throw AppError.notFound
        }
        if isFavorite {
            favoriteIds.insert(dreamId)
        } else {
            favoriteIds.remove(dreamId)
        }
    }

    func fetchFavorites(for userId: UUID) async throws -> [Dream] {
        try await fetchDreams(for: userId).filter(\.isFavorite)
    }
}

actor MockDreamAnalysisRepository: DreamAnalysisRepositoryProtocol {
    private var analyses: [UUID: DreamAnalysis]

    init(initialAnalyses: [DreamAnalysis] = []) {
        var map: [UUID: DreamAnalysis] = [:]
        for item in initialAnalyses {
            map[item.dreamId] = item
        }
        self.analyses = map
    }

    func fetchAnalysis(for dreamId: UUID) async throws -> DreamAnalysis? {
        analyses[dreamId]
    }

    func saveAnalysis(_ analysis: DreamAnalysis) async throws -> DreamAnalysis {
        analyses[analysis.dreamId] = analysis
        return analysis
    }
}

actor MockUserRepository: UserRepositoryProtocol {
    private var profiles: [UUID: UserProfile]

    init(initialProfiles: [UserProfile] = []) {
        var map: [UUID: UserProfile] = [:]
        for profile in initialProfiles {
            map[profile.id] = profile
        }
        self.profiles = map
    }

    func fetchProfile(userId: UUID) async throws -> UserProfile {
        guard let profile = profiles[userId] else {
            throw AppError.notFound
        }
        return profile
    }

    func updateProfile(_ profile: UserProfile) async throws -> UserProfile {
        profiles[profile.id] = profile
        return profile
    }
}

struct MockStorageService: StorageServiceProtocol {
    func uploadAvatar(data: Data, userId: UUID) async throws -> URL {
        throw AppError.notConfigured(service: "Supabase Storage")
    }

    func deleteAvatar(userId: UUID) async throws {
        throw AppError.notConfigured(service: "Supabase Storage")
    }
}
