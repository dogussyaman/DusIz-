import SwiftUI

struct SecondaryButton: View {
    @Environment(\.appTheme) private var theme

    let title: String
    var systemImage: String?
    var isDisabled = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: SpacingTokens.xs) {
                if let systemImage {
                    Image(systemName: systemImage)
                        .font(.system(size: ComponentMetrics.iconSizeSmall, weight: .medium))
                }
                Text(title)
                    .font(TypographyTokens.bodyEmphasis)
            }
            .foregroundStyle(theme.colors.primaryText)
            .frame(maxWidth: .infinity)
            .frame(minHeight: ComponentMetrics.secondaryButtonHeight)
            .background(
                RoundedRectangle(cornerRadius: RadiusTokens.md, style: .continuous)
                    .fill(theme.colors.cardBackground)
            )
            .overlay(
                RoundedRectangle(cornerRadius: RadiusTokens.md, style: .continuous)
                    .stroke(theme.colors.subtleBorder, lineWidth: ComponentMetrics.borderWidth)
            )
            .opacity(isDisabled ? OpacityTokens.disabled : 1.0)
        }
        .buttonStyle(.plain)
        .disabled(isDisabled)
        .accessibilityLabel(title)
    }
}

#Preview {
    VStack(spacing: SpacingTokens.md) {
        SecondaryButton(title: "Rüya Sözlüğü", systemImage: "book") {}
        SecondaryButton(title: "Pasif", isDisabled: true) {}
    }
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
