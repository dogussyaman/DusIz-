import { AppError } from '../../core/errorHandling/appError';
import {
  DEFAULT_FREE_ENTITLEMENT,
  hasPremiumAccess,
  type EntitlementStatus,
  type SubscriptionTier,
} from '../../domain/models';

export interface SubscriptionPlanDescriptor {
  id: string;
  displayTitle: string;
  tier: SubscriptionTier;
}

/** Wraps future StoreKit 2 / Google Play Billing flows (requires EAS Build, not Expo Go). */
export interface SubscriptionServiceProtocol {
  fetchAvailablePlans(): Promise<SubscriptionPlanDescriptor[]>;
  fetchCurrentEntitlement(): Promise<EntitlementStatus>;
  restorePurchases(): Promise<EntitlementStatus>;
}

export interface EntitlementServiceProtocol {
  readonly currentStatus: EntitlementStatus;
  refreshEntitlement(): Promise<EntitlementStatus>;
  canAccessPremiumFeatures(): boolean;
}

export class PlaceholderSubscriptionService implements SubscriptionServiceProtocol {
  async fetchAvailablePlans(): Promise<SubscriptionPlanDescriptor[]> {
    return [];
  }

  async fetchCurrentEntitlement(): Promise<EntitlementStatus> {
    return DEFAULT_FREE_ENTITLEMENT;
  }

  async restorePurchases(): Promise<EntitlementStatus> {
    throw AppError.subscriptionUnavailable();
  }
}

export class EntitlementService implements EntitlementServiceProtocol {
  private cachedStatus: EntitlementStatus = DEFAULT_FREE_ENTITLEMENT;

  constructor(private readonly subscriptionService: SubscriptionServiceProtocol) {}

  get currentStatus(): EntitlementStatus {
    return this.cachedStatus;
  }

  async refreshEntitlement(): Promise<EntitlementStatus> {
    this.cachedStatus = await this.subscriptionService.fetchCurrentEntitlement();
    return this.cachedStatus;
  }

  canAccessPremiumFeatures(): boolean {
    return hasPremiumAccess(this.cachedStatus);
  }
}
