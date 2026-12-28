import SwiftUI

struct HomeView: View {
    @Environment(\.appTheme) private var theme
    @EnvironmentObject private var coordinator: AppCoordinator
    @EnvironmentObject private var dependencies: DependencyContainer

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: SpacingTokens.lg) {
                CustomNavigationHeader(
                    title: dependencies.environment.brandDisplayName,
                    subtitle: String(localized: "home.subtitle")
                ) {
                    IconButton(
                        systemImage: "gearshape",
                        accessibilityTitle: String(localized: "settings.title")
                    ) {
                        coordinator.navigate(to: .settings)
                    }
                }

                if dependencies.environment.usesMockServices {
                    CustomCard(padding: SpacingTokens.sm) {
                        HStack(spacing: SpacingTokens.xs) {
                            Image(systemName: "info.circle")
                                .foregroundStyle(theme.colors.goldAccent)
                            Text("common.mockModeNotice")
                                .font(TypographyTokens.caption)
                                .foregroundStyle(theme.colors.secondaryText)
                        }
                    }
                }

                GlassCard {
                    VStack(alignment: .leading, spacing: SpacingTokens.sm) {
                        Text("home.heroTitle")
                            .font(TypographyTokens.title3)
                            .foregroundStyle(theme.colors.primaryText)
                        Text("common.developmentPlaceholder")
                            .font(TypographyTokens.subheadline)
                            .foregroundStyle(theme.colors.secondaryText)
                        PrimaryButton(
                            title: String(localized: "home.goToDreamEntry"),
                            systemImage: "moon.stars"
                        ) {
                            coordinator.selectedTab = .dreamEntry
                        }
                    }
                }

                SectionHeader(title: String(localized: "home.quickAccess"))

                VStack(spacing: SpacingTokens.sm) {
                    SecondaryButton(
                        title: String(localized: "dictionary.title"),
                        systemImage: "book"
                    ) {
                        coordinator.navigate(to: .dreamDictionary)
                    }
                    SecondaryButton(
                        title: String(localized: "favorites.title"),
                        systemImage: "heart"
                    ) {
                        coordinator.navigate(to: .favorites)
                    }
                    SecondaryButton(
                        title: String(localized: "home.openSubscription"),
                        systemImage: "sparkles"
                    ) {
                        coordinator.present(sheet: .subscription)
                    }
                }

                Text(AppConstants.Legal.interpretationDisclaimer)
                    .font(TypographyTokens.footnote)
                    .foregroundStyle(theme.colors.mutedText)
                    .padding(.top, SpacingTokens.xs)
            }
            .padding(SpacingTokens.md)
            .padding(.bottom, ComponentMetrics.tabBarHeight + SpacingTokens.xl)
        }
        .appScreenBackground()
        .toolbar(.hidden, for: .navigationBar)
    }
}

#Preview {
    NavigationStack {
        HomeView()
    }
    .environmentObject(DependencyContainer.preview)
    .environmentObject(AppCoordinator())
}
