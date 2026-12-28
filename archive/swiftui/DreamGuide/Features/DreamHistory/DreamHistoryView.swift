import SwiftUI

struct DreamHistoryView: View {
    @EnvironmentObject private var coordinator: AppCoordinator

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: SpacingTokens.lg) {
                CustomNavigationHeader(
                    title: String(localized: "history.title"),
                    subtitle: String(localized: "history.subtitle")
                )

                EmptyStateView(
                    systemImage: "book.closed",
                    title: String(localized: "history.emptyTitle"),
                    message: String(localized: "common.developmentPlaceholder"),
                    actionTitle: String(localized: "history.viewFavorites")
                ) {
                    coordinator.navigate(to: .favorites)
                }
            }
            .padding(SpacingTokens.md)
            .padding(.bottom, ComponentMetrics.tabBarHeight + SpacingTokens.xl)
        }
        .appScreenBackground()
        .toolbar(.hidden, for: .navigationBar)
    }
}

#Preview {
    NavigationStack {
        DreamHistoryView()
    }
    .environmentObject(AppCoordinator())
}
