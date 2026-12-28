import SwiftUI

struct RootView: View {
    @EnvironmentObject private var coordinator: AppCoordinator
    @EnvironmentObject private var dependencies: DependencyContainer
    @Environment(\.appTheme) private var theme

    var body: some View {
        ZStack(alignment: .bottom) {
            // Keep all four tab stacks alive so ViewModels, drafts, scroll positions,
            // and NavigationPath values survive tab switches.
            ZStack {
                tabStack(for: .home, path: $coordinator.homePath) {
                    HomeView()
                }
                tabStack(for: .dreamEntry, path: $coordinator.entryPath) {
                    DreamEntryView()
                }
                tabStack(for: .dreamHistory, path: $coordinator.historyPath) {
                    DreamHistoryView()
                }
                tabStack(for: .profile, path: $coordinator.profilePath) {
                    ProfileView()
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            CustomTabBar(selectedTab: $coordinator.selectedTab)
        }
        .appScreenBackground()
        .sheet(item: $coordinator.presentedSheet) { sheet in
            sheetContent(for: sheet)
                .environmentObject(dependencies)
                .environmentObject(coordinator)
        }
        .fullScreenCover(item: $coordinator.presentedFullScreenCover) { cover in
            switch cover {
            case .onboarding:
                OnboardingView()
                    .environmentObject(dependencies)
                    .environmentObject(coordinator)
            }
        }
    }

    private func tabStack<Content: View>(
        for tab: AppTab,
        path: Binding<NavigationPath>,
        @ViewBuilder content: () -> Content
    ) -> some View {
        let isSelected = coordinator.selectedTab == tab
        return NavigationStack(path: path) {
            content()
                .navigationDestination(for: AppRoute.self, destination: destinationView)
        }
        .opacity(isSelected ? 1 : 0)
        .allowsHitTesting(isSelected)
        .disabled(!isSelected)
        .accessibilityHidden(!isSelected)
        .zIndex(isSelected ? 1 : 0)
    }

    @ViewBuilder
    private func sheetContent(for sheet: AppSheet) -> some View {
        switch sheet {
        case .authentication:
            AuthenticationView()
        case .subscription:
            NavigationStack {
                SubscriptionView()
                    .toolbar {
                        closeToolbarItem
                    }
            }
        case .dreamEntryQuick:
            NavigationStack {
                DreamEntryView(isPresentedModally: true)
                    .toolbar {
                        closeToolbarItem
                    }
            }
        }
    }

    private var closeToolbarItem: some ToolbarContent {
        ToolbarItem(placement: .topBarTrailing) {
            Button("common.close") {
                coordinator.dismissModal()
            }
            .foregroundStyle(theme.colors.primaryAccent)
        }
    }

    @ViewBuilder
    private func destinationView(for route: AppRoute) -> some View {
        switch route {
        case .dreamDetail(let dreamId):
            DreamAnalysisView(dreamId: dreamId)
        case .dreamAnalysis(let dreamId):
            DreamAnalysisView(dreamId: dreamId)
        case .dreamDictionary:
            DreamDictionaryView()
        case .favorites:
            FavoritesView()
        case .settings:
            SettingsView()
        case .subscription:
            SubscriptionView()
        }
    }
}

#Preview {
    RootView()
        .environmentObject(DependencyContainer.preview)
        .environmentObject(AppCoordinator())
}
