import Foundation

/// Use case boundary for retrieving a user's dream journal entries.
struct FetchDreamsUseCase: Sendable {
    private let repository: DreamRepositoryProtocol

    init(repository: DreamRepositoryProtocol) {
        self.repository = repository
    }

    func execute(userId: UUID) async throws -> [Dream] {
        try await repository.fetchDreams(for: userId)
    }
}

/// Use case boundary for requesting a symbolic dream analysis through the service layer.
struct AnalyzeDreamUseCase: Sendable {
    private let service: DreamAnalysisServiceProtocol

    init(service: DreamAnalysisServiceProtocol) {
        self.service = service
    }

    func execute(dream: Dream) async throws -> DreamAnalysis {
        try await service.analyze(dream: dream)
    }
}
