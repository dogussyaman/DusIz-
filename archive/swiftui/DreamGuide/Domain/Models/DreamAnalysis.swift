import Foundation

/// Structured interpretation result produced through backend AI orchestration.
/// Always carries an explicit symbolic/subjective disclaimer.
struct DreamAnalysis: Identifiable, Codable, Equatable, Sendable {
    let id: UUID
    let dreamId: UUID
    var summary: String
    var interpretation: String
    var symbols: [DreamSymbol]
    var emotionalThemes: [String]
    var reflectionQuestions: [String]
    var disclaimer: String
    var createdAt: Date
}
