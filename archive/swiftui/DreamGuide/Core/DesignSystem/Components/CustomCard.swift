import SwiftUI

struct CustomCard<Content: View>: View {
    @Environment(\.appTheme) private var theme

    let padding: CGFloat
    let content: Content

    init(padding: CGFloat = SpacingTokens.md, @ViewBuilder content: () -> Content) {
        self.padding = padding
        self.content = content()
    }

    var body: some View {
        content
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                RoundedRectangle(cornerRadius: RadiusTokens.lg, style: .continuous)
                    .fill(theme.colors.cardBackground)
            )
            .overlay(
                RoundedRectangle(cornerRadius: RadiusTokens.lg, style: .continuous)
                    .stroke(
                        theme.colors.subtleBorder.opacity(OpacityTokens.cardBorder),
                        lineWidth: ComponentMetrics.borderWidth
                    )
            )
    }
}

#Preview {
    CustomCard {
        VStack(alignment: .leading, spacing: SpacingTokens.xs) {
            Text("Kart Başlığı")
                .font(TypographyTokens.headline)
                .foregroundStyle(ColorTokens.primaryText)
            Text("Standart kart bileşeni önizleme metni.")
                .font(TypographyTokens.subheadline)
                .foregroundStyle(ColorTokens.secondaryText)
        }
    }
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
