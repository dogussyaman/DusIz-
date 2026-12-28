import SwiftUI

struct DreamDictionaryView: View {
    var body: some View {
        ScrollView {
            VStack(spacing: SpacingTokens.lg) {
                EmptyStateView(
                    systemImage: "text.book.closed",
                    title: String(localized: "dictionary.title"),
                    message: String(localized: "dictionary.placeholderMessage")
                )
            }
            .padding(SpacingTokens.md)
            .padding(.bottom, ComponentMetrics.tabBarHeight + SpacingTokens.xl)
        }
        .appScreenBackground()
        .navigationTitle(Text("dictionary.title"))
        .navigationBarTitleDisplayMode(.inline)
    }
}

#Preview {
    NavigationStack {
        DreamDictionaryView()
    }
}
