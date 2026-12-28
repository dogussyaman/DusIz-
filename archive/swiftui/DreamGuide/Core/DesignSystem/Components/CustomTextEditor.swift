import SwiftUI

struct CustomTextEditor: View {
    @Environment(\.appTheme) private var theme

    let label: String
    let placeholder: String
    @Binding var text: String

    var body: some View {
        VStack(alignment: .leading, spacing: SpacingTokens.xs) {
            Text(label)
                .font(TypographyTokens.caption)
                .foregroundStyle(theme.colors.secondaryText)

            ZStack(alignment: .topLeading) {
                if text.isEmpty {
                    Text(placeholder)
                        .font(TypographyTokens.body)
                        .foregroundStyle(theme.colors.mutedText)
                        .padding(.horizontal, SpacingTokens.md)
                        .padding(.vertical, SpacingTokens.sm)
                        .allowsHitTesting(false)
                }

                TextEditor(text: $text)
                    .font(TypographyTokens.body)
                    .foregroundStyle(theme.colors.primaryText)
                    .scrollContentBackground(.hidden)
                    .padding(.horizontal, SpacingTokens.xs)
                    .padding(.vertical, SpacingTokens.xxs)
            }
            .frame(minHeight: ComponentMetrics.textEditorMinHeight)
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
    CustomTextEditor(
        label: "Rüya Notu",
        placeholder: "Hatırladığınız detayları yazın...",
        text: .constant("")
    )
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
