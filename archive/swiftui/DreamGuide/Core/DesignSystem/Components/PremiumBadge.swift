import SwiftUI

struct PremiumBadge: View {
    @Environment(\.appTheme) private var theme

    var title = String(localized: "common.premium")

    var body: some View {
        HStack(spacing: SpacingTokens.xxs) {
            Image(systemName: "sparkles")
                .font(TypographyTokens.badge)
            Text(title)
                .font(TypographyTokens.badge)
        }
        .foregroundStyle(theme.colors.primaryBackground)
        .padding(.horizontal, SpacingTokens.xs)
        .padding(.vertical, SpacingTokens.xxs)
        .background(
            Capsule()
                .fill(theme.colors.goldAccent)
        )
        .accessibilityLabel(title)
    }
}

#Preview {
    PremiumBadge()
        .padding(SpacingTokens.md)
        .appScreenBackground()
}
