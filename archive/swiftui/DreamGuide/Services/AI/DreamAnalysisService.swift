import Foundation

/// Structured JSON response contract expected from our future backend AI Edge Function.
/// The iOS client must NEVER call third-party AI providers directly.
struct DreamAnalysisResponse: Codable, Equatable, Sendable {
    let summary: String
    let symbols: [DreamSymbolPayload]
    let emotionalThemes: [String]
    let interpretation: String
    let reflectionQuestions: [String]
    let disclaimer: String

    enum CodingKeys: String, CodingKey {
        case summary
        case symbols
        case emotionalThemes = "emotional_themes"
        case interpretation
        case reflectionQuestions = "reflection_questions"
        case disclaimer
    }
}

struct DreamSymbolPayload: Codable, Equatable, Sendable {
    let name: String
    let explanation: String
}

/// Request payload forwarded from the app to our backend API (never directly to an AI vendor).
struct DreamAnalysisRequestPayload: Codable, Equatable, Sendable {
    let dreamId: UUID
    let promptTemplateVersion: String
    let localeIdentifier: String
    let title: String
    let content: String
    let mood: String?
}

/// Swappable provider protocol so the backend AI engine can change without touching app code.
protocol DreamAnalysisProviderProtocol: Sendable {
    func requestAnalysis(payload: DreamAnalysisRequestPayload) async throws -> DreamAnalysisResponse
}

/// Builds a versioned request payload without embedding sensitive provider prompts in the client.
protocol DreamPromptBuilderProtocol: Sendable {
    func buildPayload(for dream: Dream, locale: Locale) -> DreamAnalysisRequestPayload
}

protocol DreamAnalysisServiceProtocol: Sendable {
    func analyze(dream: Dream) async throws -> DreamAnalysis
}

struct DefaultDreamPromptBuilder: DreamPromptBuilderProtocol {
    static let currentTemplateVersion = "v1"

    func buildPayload(for dream: Dream, locale: Locale = .current) -> DreamAnalysisRequestPayload {
        DreamAnalysisRequestPayload(
            dreamId: dream.id,
            promptTemplateVersion: Self.currentTemplateVersion,
            localeIdentifier: locale.identifier,
            title: dream.title,
            content: dream.content,
            mood: dream.mood?.rawValue
        )
    }
}

/// Default placeholder provider preventing accidental AI calls during the foundation phase.
struct UnconfiguredDreamAnalysisProvider: DreamAnalysisProviderProtocol {
    func requestAnalysis(payload: DreamAnalysisRequestPayload) async throws -> DreamAnalysisResponse {
        throw AppError.notConfigured(service: "Yapay Zekâ Rüya Analizi Backend")
    }
}

/// Orchestrates payload building, backend analysis provider call, mapping, and repository storage.
final class DreamAnalysisService: DreamAnalysisServiceProtocol, Sendable {
    private let provider: DreamAnalysisProviderProtocol
    private let promptBuilder: DreamPromptBuilderProtocol
    private let repository: DreamAnalysisRepositoryProtocol

    init(
        provider: DreamAnalysisProviderProtocol,
        promptBuilder: DreamPromptBuilderProtocol,
        repository: DreamAnalysisRepositoryProtocol
    ) {
        self.provider = provider
        self.promptBuilder = promptBuilder
        self.repository = repository
    }

    func analyze(dream: Dream) async throws -> DreamAnalysis {
        let payload = promptBuilder.buildPayload(for: dream, locale: .current)
        let response = try await provider.requestAnalysis(payload: payload)
        let domainAnalysis = DomainMappers.toDomain(response, dreamId: dream.id)
        return try await repository.saveAnalysis(domainAnalysis)
    }
}
