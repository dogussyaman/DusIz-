import CoreGraphics

/// Centralized spacing, corner radius, and component dimension tokens.
enum SpacingTokens {
    static let xxs: CGFloat = 4
    static let xs: CGFloat = 8
    static let sm: CGFloat = 12
    static let md: CGFloat = 16
    static let lg: CGFloat = 20
    static let xl: CGFloat = 24
    static let xxl: CGFloat = 32
    static let xxxl: CGFloat = 40
}

enum RadiusTokens {
    static let sm: CGFloat = 10
    static let md: CGFloat = 14
    static let lg: CGFloat = 18
    static let xl: CGFloat = 24
    static let pill: CGFloat = 999
}

enum ComponentMetrics {
    static let buttonHeight: CGFloat = 52
    static let secondaryButtonHeight: CGFloat = 48
    static let iconButtonSize: CGFloat = 44
    static let textFieldMinHeight: CGFloat = 50
    static let textEditorMinHeight: CGFloat = 140
    static let avatarSmall: CGFloat = 36
    static let avatarMedium: CGFloat = 52
    static let avatarLarge: CGFloat = 76
    static let tabBarHeight: CGFloat = 68
    static let borderWidth: CGFloat = 1
    static let iconSizeSmall: CGFloat = 16
    static let iconSizeMedium: CGFloat = 20
    static let iconSizeLarge: CGFloat = 28
}
