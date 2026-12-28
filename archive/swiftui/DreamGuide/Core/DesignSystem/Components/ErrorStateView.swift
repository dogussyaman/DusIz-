import SwiftUI

struct ErrorStateView: View {
    @Environment(\.appTheme) private var theme

    let title: String
    let message: String
    var retryTitle = String(localized: "common.retry")
    var onRetry: (() -> Void)?

    var body: some View {
        VStack(spacing: SpacingTokens.md) {
            Image(systemName: "exclamationmark.circle")
                .font(.system(size: ComponentMetrics.iconSizeLarge, weight: .medium))
                .foregroundStyle(theme.colors.error)

            VStack(spacing: SpacingTokens.xs) {
                Text(title)
                    .font(TypographyTokens.title3)
                    .foregroundStyle(theme.colors.primaryText)
                    .multilineTextAlignment(.center)

                Text(message)
                    .font(TypographyTokens.subheadline)
                    .foregroundStyle(theme.colors.secondaryText)
                    .multilineTextAlignment(.center)
            }

            if let onRetry {
                SecondaryButton(title: retryTitle, systemImage: "arrow.clockwise", action: onRetry)
                    .padding(.top, SpacingTokens.xs)
            }
        }
        .padding(SpacingTokens.xl)
        .frame(maxWidth: .infinity)
    }
}

#Preview {
    ErrorStateView(
        title: "Bir sorun oluştu",
        message: "Servis şu anda kullanılamıyor."
    ) {}
    .appScreenBackground()
}
