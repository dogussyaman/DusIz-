import SwiftUI

struct EmptyStateView: View {
    @Environment(\.appTheme) private var theme

    let systemImage: String
    let title: String
    let message: String
    var actionTitle: String?
    var action: (() -> Void)?

    var body: some View {
        VStack(spacing: SpacingTokens.md) {
            Image(systemName: systemImage)
                .font(.system(size: ComponentMetrics.iconSizeLarge, weight: .light))
                .foregroundStyle(theme.colors.primaryAccent)
                .frame(width: ComponentMetrics.avatarLarge, height: ComponentMetrics.avatarLarge)
                .background(
                    Circle()
                        .fill(theme.colors.cardBackground)
                )
                .overlay(
                    Circle()
                        .stroke(theme.colors.subtleBorder, lineWidth: ComponentMetrics.borderWidth)
                )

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

            if let actionTitle, let action {
                SecondaryButton(title: actionTitle, action: action)
                    .padding(.top, SpacingTokens.xs)
            }
        }
        .padding(SpacingTokens.xl)
        .frame(maxWidth: .infinity)
    }
}

#Preview {
    EmptyStateView(
        systemImage: "moon.stars",
        title: "Henüz kayıtlı rüya yok",
        message: "İlk rüya kaydı özelliği sonraki aşamada eklenecektir.",
        actionTitle: "Anasayfaya Dön"
    ) {}
    .appScreenBackground()
}
