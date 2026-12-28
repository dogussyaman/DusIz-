import SwiftUI

struct ProfileView: View {
    @Environment(\.appTheme) private var theme
    @EnvironmentObject private var coordinator: AppCoordinator
    @EnvironmentObject private var dependencies: DependencyContainer

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: SpacingTokens.lg) {
                CustomNavigationHeader(
                    title: String(localized: "profile.title"),
                    subtitle: String(localized: "profile.subtitle")
                )

                CustomCard {
                    HStack(spacing: SpacingTokens.md) {
                        AvatarView(displayName: nil, size: ComponentMetrics.avatarMedium)

                        VStack(alignment: .leading, spacing: SpacingTokens.xxs) {
                            Text("profile.guestTitle")
                                .font(TypographyTokens.headline)
                                .foregroundStyle(theme.colors.primaryText)
                            Text(
                                dependencies.environment.usesMockServices
                                    ? LocalizedStringKey("profile.devModeStatus")
                                    : LocalizedStringKey("profile.signedOutStatus")
                            )
                            .font(TypographyTokens.caption)
                            .foregroundStyle(theme.colors.secondaryText)
                        }

                        Spacer()
                    }
                }

                VStack(spacing: SpacingTokens.sm) {
                    SecondaryButton(
                        title: String(localized: "profile.openAuth"),
                        systemImage: "person.badge.key"
                    ) {
                        coordinator.present(sheet: .authentication)
                    }
                    SecondaryButton(
                        title: String(localized: "subscription.title"),
                        systemImage: "sparkles"
                    ) {
                        coordinator.navigate(to: .subscription)
                    }
                    SecondaryButton(
                        title: String(localized: "settings.title"),
                        systemImage: "gearshape"
                    ) {
                        coordinator.navigate(to: .settings)
                    }
                    SecondaryButton(
                        title: String(localized: "profile.openOnboarding"),
                        systemImage: "rectangle.portrait.on.rectangle.portrait"
                    ) {
                        coordinator.present(fullScreenCover: .onboarding)
                    }
                }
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
        ProfileView()
    }
    .environmentObject(DependencyContainer.preview)
    .environmentObject(AppCoordinator())
}
