import SwiftUI

struct CustomTextField: View {
    @Environment(\.appTheme) private var theme

    let label: String
    let placeholder: String
    @Binding var text: String
    var isSecure = false

    var body: some View {
        VStack(alignment: .leading, spacing: SpacingTokens.xs) {
            Text(label)
                .font(TypographyTokens.caption)
                .foregroundStyle(theme.colors.secondaryText)

            Group {
                if isSecure {
                    SecureField(
                        "",
                        text: $text,
                        prompt: Text(placeholder).foregroundStyle(theme.colors.mutedText)
                    )
                } else {
                    TextField(
                        "",
                        text: $text,
                        prompt: Text(placeholder).foregroundStyle(theme.colors.mutedText)
                    )
                }
            }
            .font(TypographyTokens.body)
            .foregroundStyle(theme.colors.primaryText)
            .padding(.horizontal, SpacingTokens.md)
            .frame(minHeight: ComponentMetrics.textFieldMinHeight)
            .background(
                RoundedRectangle(cornerRadius: RadiusTokens.md, style: .continuous)
                    .fill(theme.colors.cardBackground)
            )
            .overlay(
                RoundedRectangle(cornerRadius: RadiusTokens.md, style: .continuous)
                    .stroke(theme.colors.subtleBorder, lineWidth: ComponentMetrics.borderWidth)
            )
        }
    }
}

#Preview {
    CustomTextField(
        label: "Rüya Başlığı",
        placeholder: "Örn. Sessiz denizde fener",
        text: .constant("")
    )
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
