import SwiftUI

struct FavoritesView: View {
    var body: some View {
        ScrollView {
            VStack(spacing: SpacingTokens.lg) {
                EmptyStateView(
                    systemImage: "heart",
                    title: String(localized: "favorites.title"),
                    message: String(localized: "favorites.placeholderMessage")
                )
            }
            .padding(SpacingTokens.md)
            .padding(.bottom, ComponentMetrics.tabBarHeight + SpacingTokens.xl)
        }
        .appScreenBackground()
        .navigationTitle(Text("favorites.title"))
        .navigationBarTitleDisplayMode(.inline)
    }
}

#Preview {
    NavigationStack {
        FavoritesView()
    }
}
