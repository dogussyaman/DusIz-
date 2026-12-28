import SwiftUI

/// Subtle translucent card reserved for featured hero surfaces (used sparingly).
struct GlassCard<Content: View>: View {
    @Environment(\.appTheme) private var theme

    let padding: CGFloat
    let content: Content

    init(padding: CGFloat = SpacingTokens.lg, @ViewBuilder content: () -> Content) {
        self.padding = padding
        self.content = content()
    }

    var body: some View {
        content
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                RoundedRectangle(cornerRadius: RadiusTokens.xl, style: .continuous)
                    .fill(.ultraThinMaterial)
                    .opacity(OpacityTokens.glassMaterial)
            )
            .background(
                RoundedRectangle(cornerRadius: RadiusTokens.xl, style: .continuous)
                    .fill(theme.colors.cardBackground.opacity(OpacityTokens.glassFill))
            )
            .overlay(
                RoundedRectangle(cornerRadius: RadiusTokens.xl, style: .continuous)
                    .stroke(
                        LinearGradient(
                            colors: [
                                theme.colors.secondaryAccent.opacity(OpacityTokens.glassBorderPrimary),
                                theme.colors.subtleBorder.opacity(OpacityTokens.glassBorderSecondary)
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        lineWidth: ComponentMetrics.borderWidth
                    )
            )
    }
}

#Preview {
    GlassCard {
        VStack(alignment: .leading, spacing: SpacingTokens.xs) {
            Text("Öne Çıkan Alan")
                .font(TypographyTokens.title3)
                .foregroundStyle(ColorTokens.primaryText)
            Text("Cam efekti yalnızca vurgulu yüzeylerde ölçülü kullanılır.")
                .font(TypographyTokens.subheadline)
                .foregroundStyle(ColorTokens.secondaryText)
        }
    }
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
