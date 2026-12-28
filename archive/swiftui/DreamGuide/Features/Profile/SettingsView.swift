import SwiftUI

struct SettingsView: View {
    @Environment(\.appTheme) private var theme
    @EnvironmentObject private var dependencies: DependencyContainer

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: SpacingTokens.md) {
                CustomCard {
                    VStack(alignment: .leading, spacing: SpacingTokens.sm) {
                        Text("settings.appInfoTitle")
                            .font(TypographyTokens.headline)
                            .foregroundStyle(theme.colors.primaryText)
                        DividerView()
                        infoRow(
                            title: String(localized: "settings.brandNameLabel"),
                            value: dependencies.environment.brandDisplayName
                        )
                        infoRow(
                            title: String(localized: "settings.codeNameLabel"),
                            value: AppConstants.Brand.codeName
                        )
                        infoRow(
                            title: String(localized: "settings.environmentLabel"),
                            value: dependencies.environment.kind.rawValue
                        )
                        infoRow(
                            title: String(localized: "settings.backendStatusLabel"),
                            value: dependencies.environment.isSupabaseConfigured
                                ? String(localized: "settings.backendConfigured")
                                : String(localized: "settings.backendMock")
                        )
                    }
                }

                CustomCard(padding: SpacingTokens.sm) {
                    Text(AppConstants.Legal.interpretationDisclaimer)
                        .font(TypographyTokens.footnote)
                        .foregroundStyle(theme.colors.mutedText)
                }
            }
            .padding(SpacingTokens.md)
            .padding(.bottom, ComponentMetrics.tabBarHeight + SpacingTokens.xl)
        }
        .appScreenBackground()
        .navigationTitle(Text("settings.title"))
        .navigationBarTitleDisplayMode(.inline)
    }

    private func infoRow(title: String, value: String) -> some View {
        HStack {
            Text(title)
                .font(TypographyTokens.subheadline)
                .foregroundStyle(theme.colors.secondaryText)
            Spacer()
            Text(value)
                .font(TypographyTokens.caption)
                .foregroundStyle(theme.colors.primaryText)
        }
    }
}

#Preview {
    NavigationStack {
        SettingsView()
    }
    .environmentObject(DependencyContainer.preview)
}
