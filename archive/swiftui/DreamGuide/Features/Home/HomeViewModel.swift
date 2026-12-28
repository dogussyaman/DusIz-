import Foundation

@MainActor
final class HomeViewModel: ObservableObject {
    @Published private(set) var environmentNotice: String?

    init(environment: AppEnvironment) {
        if environment.usesMockServices {
            self.environmentNotice = String(localized: "common.mockModeNotice")
        }
    }
}
