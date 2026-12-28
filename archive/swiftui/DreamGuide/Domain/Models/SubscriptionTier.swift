import Foundation

/// High-level subscription tier for entitlement checks.
enum SubscriptionTier: String, Codable, Equatable, Sendable {
    case free
    case premium
}

/// Source of truth that verified the current user's entitlement state.
enum EntitlementVerificationSource: String, Codable, Equatable, Sendable {
    case unverified
    case localPlaceholder
    case storeKitVerified
    case serverVerified
}

/// Centralized entitlement state avoiding reliance on a single mutable local boolean.
struct EntitlementStatus: Codable, Equatable, Sendable {
    let tier: SubscriptionTier
    let isActive: Bool
    let expiresAt: Date?
    let verificationSource: EntitlementVerificationSource
    let lastVerifiedAt: Date?

    static let defaultFree = EntitlementStatus(
        tier: .free,
        isActive: false,
        expiresAt: nil,
        verificationSource: .unverified,
        lastVerifiedAt: nil
    )

    var hasPremiumAccess: Bool {
        tier == .premium && isActive && verificationSource == .serverVerified
    }
}
