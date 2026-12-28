import Foundation

@MainActor
final class DreamHistoryViewModel: ObservableObject {
    @Published private(set) var dreams: [Dream] = []
    @Published private(set) var isLoading = false
    @Published private(set) var errorMessage: String?

    private let repository: DreamRepositoryProtocol

    init(repository: DreamRepositoryProtocol) {
        self.repository = repository
    }

    func load(userId: UUID) async {
        isLoading = true
        defer { isLoading = false }
        do {
            dreams = try await repository.fetchDreams(for: userId)
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
