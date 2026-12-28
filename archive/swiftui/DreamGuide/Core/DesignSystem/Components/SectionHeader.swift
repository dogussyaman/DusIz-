import SwiftUI

struct SectionHeader: View {
    @Environment(\.appTheme) private var theme

    let title: String
    var actionTitle: String?
    var action: (() -> Void)?

    var body: some View {
        HStack(alignment: .firstTextBaseline) {
            Text(title)
                .font(TypographyTokens.title3)
                .foregroundStyle(theme.colors.primaryText)

            Spacer()

            if let actionTitle, let action {
                Button(actionTitle, action: action)
                    .font(TypographyTokens.subheadline)
                    .foregroundStyle(theme.colors.primaryAccent)
            }
        }
    }
}

#Preview {
    SectionHeader(title: "Son Rüyalar", actionTitle: "Tümünü Gör") {}
        .padding(SpacingTokens.md)
        .appScreenBackground()
}
