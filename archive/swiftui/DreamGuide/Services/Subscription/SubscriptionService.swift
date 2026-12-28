import Foundation

/// Abstract StoreKit 2 product descriptor kept free of hardcoded IDs and prices during foundation phase.
struct SubscriptionPlanDescriptor: Identifiable, Equatable, Sendable {
    let id: String
    let displayTitle: String
    let tier: SubscriptionTier
}

/// Protocol wrapping StoreKit 2 purchase, restore, and verification flows.
protocol SubscriptionServiceProtocol: Sendable {
    func fetchAvailablePlans() async throws -> [SubscriptionPlanDescriptor]
    func fetchCurrentEntitlement() async -> EntitlementStatus
    func restorePurchases() async throws -> EntitlementStatus
}

/// Centralized entitlement service guarding access to premium features.
protocol EntitlementServiceProtocol: Sendable {
    var currentStatus: EntitlementStatus { get async }
    func refreshEntitlement() async -> EntitlementStatus
    func canAccessPremiumFeatures() async -> Bool
}

/// Foundation placeholder that never initiates real StoreKit purchases or fake upgrades.
struct PlaceholderSubscriptionService: SubscriptionServiceProtocol {
    func fetchAvailablePlans() async throws -> [SubscriptionPlanDescriptor] {
        []
    }

    func fetchCurrentEntitlement() async -> EntitlementStatus {
        .defaultFree
    }

    func restorePurchases() async throws -> EntitlementStatus {
        throw AppError.subscriptionUnavailable
    }
}

/// Actor-isolated entitlement manager ensuring thread-safe centralized subscription checks.
actor EntitlementService: EntitlementServiceProtocol {
    private let subscriptionService: SubscriptionServiceProtocol
    private var cachedStatus: EntitlementStatus = .defaultFree

    init(subscriptionService: SubscriptionServiceProtocol) {
        self.subscriptionService = subscriptionService
    }

    var currentStatus: EntitlementStatus {
        cachedStatus
    }

    func refreshEntitlement() async -> EntitlementStatus {
        let status = await subscriptionService.fetchCurrentEntitlement()
        cachedStatus = status
        return status
    }

    func canAccessPremiumFeatures() async -> Bool {
        cachedStatus.hasPremiumAccess
    }
}
