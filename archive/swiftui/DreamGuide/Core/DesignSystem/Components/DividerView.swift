import SwiftUI

struct DividerView: View {
    @Environment(\.appTheme) private var theme

    var body: some View {
        Rectangle()
            .fill(theme.colors.subtleBorder.opacity(OpacityTokens.divider))
            .frame(height: ComponentMetrics.borderWidth)
    }
}

#Preview {
    DividerView()
        .padding(SpacingTokens.md)
        .appScreenBackground()
}
