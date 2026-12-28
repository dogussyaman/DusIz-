import SwiftUI

struct SubscriptionView: View {
    @Environment(\.appTheme) private var theme

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: SpacingTokens.lg) {
                HStack {
                    Text("subscription.title")
                        .font(TypographyTokens.title2)
                        .foregroundStyle(theme.colors.primaryText)
                    Spacer()
                    PremiumBadge()
                }

                EmptyStateView(
                    systemImage: "sparkles",
                    title: String(localized: "subscription.placeholderTitle"),
                    message: String(localized: "subscription.placeholderMessage")
                )

                CustomCard {
                    VStack(alignment: .leading, spacing: SpacingTokens.xs) {
                        Text("subscription.plannedTiersTitle")
                            .font(TypographyTokens.headline)
                            .foregroundStyle(theme.colors.primaryText)
                        Text("subscription.plannedTiersBody")
                            .font(TypographyTokens.subheadline)
                            .foregroundStyle(theme.colors.secondaryText)
                    }
                }
            }
            .padding(SpacingTokens.md)
            .padding(.bottom, ComponentMetrics.tabBarHeight + SpacingTokens.xl)
        }
        .appScreenBackground()
        .navigationTitle(Text("common.premium"))
        .navigationBarTitleDisplayMode(.inline)
    }
}

#Preview {
    NavigationStack {
        SubscriptionView()
    }
}
