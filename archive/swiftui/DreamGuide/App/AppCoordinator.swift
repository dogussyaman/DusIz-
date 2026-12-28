import Foundation
import SwiftUI

/// Centralized navigation state manager for tabs, stacks, and modal flows.
@MainActor
final class AppCoordinator: ObservableObject {
    @Published var selectedTab: AppTab = .home
    @Published var homePath = NavigationPath()
    @Published var entryPath = NavigationPath()
    @Published var historyPath = NavigationPath()
    @Published var profilePath = NavigationPath()
    @Published var presentedSheet: AppSheet?
    @Published var presentedFullScreenCover: AppFullScreenCover?

    func navigate(to route: AppRoute, in tab: AppTab? = nil) {
        let targetTab = tab ?? selectedTab
        selectedTab = targetTab

        switch targetTab {
        case .home:
            homePath.append(route)
        case .dreamEntry:
            entryPath.append(route)
        case .dreamHistory:
            historyPath.append(route)
        case .profile:
            profilePath.append(route)
        }
    }

    func popToRoot(for tab: AppTab) {
        switch tab {
        case .home:
            homePath = NavigationPath()
        case .dreamEntry:
            entryPath = NavigationPath()
        case .dreamHistory:
            historyPath = NavigationPath()
        case .profile:
            profilePath = NavigationPath()
        }
    }

    func present(sheet: AppSheet) {
        presentedSheet = sheet
    }

    func present(fullScreenCover: AppFullScreenCover) {
        presentedFullScreenCover = fullScreenCover
    }

    func dismissModal() {
        presentedSheet = nil
        presentedFullScreenCover = nil
    }
}
