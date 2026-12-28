import Foundation

struct DreamSymbol: Identifiable, Codable, Equatable, Sendable {
    let id: UUID
    var name: String
    var explanation: String
}
