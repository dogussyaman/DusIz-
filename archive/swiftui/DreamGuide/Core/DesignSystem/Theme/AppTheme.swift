import SwiftUI

/// Theme container injected through SwiftUI Environment to support future Light Mode themes.
struct AppTheme {
    let colors: ThemeColors
    let isDark: Bool

    static let dark = AppTheme(colors: ColorTokens.dark, isDark: true)
}

private struct AppThemeEnvironmentKey: EnvironmentKey {
    static let defaultValue: AppTheme = .dark
}

extension EnvironmentValues {
    var appTheme: AppTheme {
        get { self[AppThemeEnvironmentKey.self] }
        set { self[AppThemeEnvironmentKey.self] = newValue }
    }
}
