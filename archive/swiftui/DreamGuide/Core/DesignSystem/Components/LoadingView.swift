import SwiftUI

struct LoadingView: View {
    @Environment(\.appTheme) private var theme

    var message = String(localized: "common.loading")

    var body: some View {
        VStack(spacing: SpacingTokens.md) {
            ProgressView()
                .controlSize(.large)
                .tint(theme.colors.primaryAccent)

            Text(message)
                .font(TypographyTokens.subheadline)
                .foregroundStyle(theme.colors.secondaryText)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(SpacingTokens.xl)
    }
}

#Preview {
    LoadingView()
        .appScreenBackground()
}
