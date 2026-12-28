import SwiftUI

extension View {
    /// Applies the standard screen background from the active theme.
    func appScreenBackground() -> some View {
        modifier(AppScreenBackgroundModifier())
    }
}

private struct AppScreenBackgroundModifier: ViewModifier {
    @Environment(\.appTheme) private var theme

    func body(content: Content) -> some View {
        ZStack {
            LinearGradient(
                colors: [theme.colors.primaryBackground, theme.colors.secondaryBackground],
                startPoint: .top,
                endPoint: .bottom
            )
            .ignoresSafeArea()

            content
        }
    }
}
