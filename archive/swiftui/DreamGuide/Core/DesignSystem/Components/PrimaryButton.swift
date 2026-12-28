import SwiftUI

struct PrimaryButton: View {
    @Environment(\.appTheme) private var theme

    let title: String
    var systemImage: String?
    var isLoading = false
    var isDisabled = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: SpacingTokens.xs) {
                if isLoading {
                    ProgressView()
                        .tint(theme.colors.primaryBackground)
                } else if let systemImage {
                    Image(systemName: systemImage)
                        .font(.system(size: ComponentMetrics.iconSizeSmall, weight: .semibold))
                }
                Text(title)
                    .font(TypographyTokens.headline)
            }
            .foregroundStyle(theme.colors.primaryBackground)
            .frame(maxWidth: .infinity)
            .frame(minHeight: ComponentMetrics.buttonHeight)
            .background(
                RoundedRectangle(cornerRadius: RadiusTokens.md, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [theme.colors.primaryAccent, theme.colors.secondaryAccent],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
            )
            .opacity(isDisabled || isLoading ? OpacityTokens.disabled : 1.0)
        }
        .buttonStyle(.plain)
        .disabled(isDisabled || isLoading)
        .accessibilityLabel(title)
    }
}

#Preview {
    VStack(spacing: SpacingTokens.md) {
        PrimaryButton(title: "Devam Et", systemImage: "sparkles") {}
        PrimaryButton(title: "Yükleniyor", isLoading: true) {}
        PrimaryButton(title: "Pasif Buton", isDisabled: true) {}
    }
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
