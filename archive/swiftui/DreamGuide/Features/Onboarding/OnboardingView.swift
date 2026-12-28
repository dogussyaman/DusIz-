import SwiftUI

struct OnboardingView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var dependencies: DependencyContainer

    var body: some View {
        VStack(spacing: SpacingTokens.xl) {
            Spacer()

            EmptyStateView(
                systemImage: "moon.stars.fill",
                title: dependencies.environment.brandDisplayName,
                message: String(localized: "onboarding.placeholderMessage")
            )

            Spacer()

            PrimaryButton(title: String(localized: "common.close")) {
                dismiss()
            }
            .padding(.horizontal, SpacingTokens.md)
            .padding(.bottom, SpacingTokens.xl)
        }
        .appScreenBackground()
    }
}

#Preview {
    OnboardingView()
        .environmentObject(DependencyContainer.preview)
}
