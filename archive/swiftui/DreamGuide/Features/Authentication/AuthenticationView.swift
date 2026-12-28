import SwiftUI

struct AuthenticationView: View {
    @Environment(\.appTheme) private var theme
    @Environment(\.dismiss) private var dismiss
    @StateObject private var viewModel = AuthenticationViewModel()

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: SpacingTokens.lg) {
                    CustomNavigationHeader(
                        title: String(localized: "auth.title"),
                        subtitle: String(localized: "auth.subtitle")
                    )

                    CustomCard {
                        VStack(spacing: SpacingTokens.md) {
                            CustomTextField(
                                label: String(localized: "auth.emailLabel"),
                                placeholder: String(localized: "auth.emailPlaceholder"),
                                text: $viewModel.email
                            )
                            CustomTextField(
                                label: String(localized: "auth.passwordLabel"),
                                placeholder: String(localized: "auth.passwordPlaceholder"),
                                text: $viewModel.password,
                                isSecure: true
                            )
                        }
                    }

                    if let statusMessage = viewModel.statusMessage {
                        Text(statusMessage)
                            .font(TypographyTokens.footnote)
                            .foregroundStyle(theme.colors.goldAccent)
                    }

                    SecondaryButton(title: String(localized: "auth.checkStatusButton")) {
                        viewModel.notifyNotImplemented()
                    }
                }
                .padding(SpacingTokens.md)
            }
            .appScreenBackground()
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("common.close") {
                        dismiss()
                    }
                    .foregroundStyle(theme.colors.primaryAccent)
                }
            }
        }
    }
}

#Preview {
    AuthenticationView()
}
