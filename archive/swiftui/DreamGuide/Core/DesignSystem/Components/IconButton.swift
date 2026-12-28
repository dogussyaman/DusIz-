import SwiftUI

struct IconButton: View {
    @Environment(\.appTheme) private var theme

    let systemImage: String
    let accessibilityTitle: String
    var tint: Color?
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: systemImage)
                .font(.system(size: ComponentMetrics.iconSizeMedium, weight: .medium))
                .foregroundStyle(tint ?? theme.colors.primaryText)
                .frame(width: ComponentMetrics.iconButtonSize, height: ComponentMetrics.iconButtonSize)
                .background(
                    Circle()
                        .fill(theme.colors.cardBackground)
                )
                .overlay(
                    Circle()
                        .stroke(theme.colors.subtleBorder, lineWidth: ComponentMetrics.borderWidth)
                )
        }
        .buttonStyle(.plain)
        .accessibilityLabel(accessibilityTitle)
    }
}

#Preview {
    HStack(spacing: SpacingTokens.md) {
        IconButton(systemImage: "heart", accessibilityTitle: "Favorilere Ekle") {}
        IconButton(systemImage: "gearshape", accessibilityTitle: "Ayarlar") {}
    }
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
