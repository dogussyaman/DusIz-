import SwiftUI

struct CustomNavigationHeader<Trailing: View>: View {
    @Environment(\.appTheme) private var theme

    let title: String
    var subtitle: String?
    let trailing: Trailing

    init(
        title: String,
        subtitle: String? = nil,
        @ViewBuilder trailing: () -> Trailing = { EmptyView() }
    ) {
        self.title = title
        self.subtitle = subtitle
        self.trailing = trailing()
    }

    var body: some View {
        HStack(alignment: .center, spacing: SpacingTokens.sm) {
            VStack(alignment: .leading, spacing: SpacingTokens.xxs) {
                Text(title)
                    .font(TypographyTokens.title1)
                    .foregroundStyle(theme.colors.primaryText)

                if let subtitle, !subtitle.isEmpty {
                    Text(subtitle)
                        .font(TypographyTokens.subheadline)
                        .foregroundStyle(theme.colors.secondaryText)
                }
            }

            Spacer()

            trailing
        }
    }
}

#Preview {
    CustomNavigationHeader(
        title: "Rüya Rehberi",
        subtitle: "Kişisel rüya günlüğü iskeleti"
    ) {
        IconButton(systemImage: "gearshape", accessibilityTitle: "Ayarlar") {}
    }
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
