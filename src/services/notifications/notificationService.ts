export interface NotificationServiceProtocol {
  requestAuthorization(): Promise<boolean>;
  cancelAllReminders(): Promise<void>;
}

export class NoOpNotificationService implements NotificationServiceProtocol {
  async requestAuthorization(): Promise<boolean> {
    return false;
  }

  async cancelAllReminders(): Promise<void> {
    // Intentionally no-op during foundation phase.
  }
}
