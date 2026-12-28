import SwiftUI

struct CustomTabBar: View {
    @Environment(\.appTheme) private var theme

    @Binding var selectedTab: AppTab

    var body: some View {
        HStack(spacing: SpacingTokens.xxs) {
            ForEach(AppTab.allCases) { tab in
                let isSelected = tab == selectedTab
                Button {
                    withAnimation(AnimationTokens.tabSwitch) {
                        selectedTab = tab
                    }
                } label: {
                    VStack(spacing: SpacingTokens.xxs) {
                        Image(systemName: tab.systemImage)
                            .font(
                                .system(
                                    size: ComponentMetrics.iconSizeMedium,
                                    weight: isSelected ? .semibold : .regular
                                )
                            )
                        Text(LocalizedStringKey(tab.titleKey))
                            .font(TypographyTokens.caption)
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                    }
                    .foregroundStyle(isSelected ? theme.colors.primaryAccent : theme.colors.mutedText)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, SpacingTokens.xs)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text(LocalizedStringKey(tab.titleKey)))
                .accessibilityIdentifier("tab_\(tab.rawValue)")
            }
        }
        .padding(.horizontal, SpacingTokens.sm)
        .frame(minHeight: ComponentMetrics.tabBarHeight)
        .background(
            RoundedRectangle(cornerRadius: RadiusTokens.xl, style: .continuous)
                .fill(theme.colors.secondaryBackground.opacity(OpacityTokens.tabBarBackground))
        )
        .overlay(
            RoundedRectangle(cornerRadius: RadiusTokens.xl, style: .continuous)
                .stroke(theme.colors.subtleBorder, lineWidth: ComponentMetrics.borderWidth)
        )
        .padding(.horizontal, SpacingTokens.md)
        .padding(.bottom, SpacingTokens.xs)
    }
}

#Preview {
    CustomTabBar(selectedTab: .constant(.home))
        .appScreenBackground()
}
