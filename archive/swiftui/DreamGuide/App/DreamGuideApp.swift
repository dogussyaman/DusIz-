import SwiftUI

@main
struct DreamGuideApp: App {
    @StateObject private var dependencies: DependencyContainer
    @StateObject private var coordinator: AppCoordinator

    init() {
        let environment = AppEnvironment.current()
        let container = DependencyContainer(environment: environment)
        _dependencies = StateObject(wrappedValue: container)
        _coordinator = StateObject(wrappedValue: AppCoordinator())
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(dependencies)
                .environmentObject(coordinator)
                .environment(\.appTheme, .dark)
                .preferredColorScheme(.dark)
        }
    }
}
