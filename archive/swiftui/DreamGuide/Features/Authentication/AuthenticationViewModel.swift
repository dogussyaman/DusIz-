import Foundation

@MainActor
final class AuthenticationViewModel: ObservableObject {
    @Published var email = ""
    @Published var password = ""
    @Published private(set) var statusMessage: String?

    private let authService: AuthenticationServiceProtocol?

    init(authService: AuthenticationServiceProtocol? = nil) {
        self.authService = authService
    }

    func notifyNotImplemented() {
        statusMessage = AppError.notConfigured(
            service: String(localized: "auth.serviceName")
        ).localizedDescription
    }
}
