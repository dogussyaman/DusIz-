import SwiftUI

/// Centralized color palette defining every surface, accent, text, and semantic color.
/// Dark Mode is primary; Light Mode tokens can be added in the future via `ThemeColors`.
struct ThemeColors {
    let primaryBackground: Color
    let secondaryBackground: Color
    let cardBackground: Color
    let elevatedSurface: Color
    let subtleBorder: Color
    let primaryAccent: Color
    let secondaryAccent: Color
    let goldAccent: Color
    let primaryText: Color
    let secondaryText: Color
    let mutedText: Color
    let success: Color
    let error: Color
}

enum ColorTokens {
    static let dark = ThemeColors(
        primaryBackground: Color(hex: "#101225"),
        secondaryBackground: Color(hex: "#191C35"),
        cardBackground: Color(hex: "#202441"),
        elevatedSurface: Color(hex: "#272C4F"),
        subtleBorder: Color(hex: "#343A64"),
        primaryAccent: Color(hex: "#A78BFA"),
        secondaryAccent: Color(hex: "#C4A7FF"),
        goldAccent: Color(hex: "#D8BC83"),
        primaryText: Color(hex: "#F7F5FF"),
        secondaryText: Color(hex: "#AAAAC2"),
        mutedText: Color(hex: "#777993"),
        success: Color(hex: "#76C9A5"),
        error: Color(hex: "#E98291")
    )

    // Convenience static accessors aligned with the primary dark palette.
    static let primaryBackground = dark.primaryBackground
    static let secondaryBackground = dark.secondaryBackground
    static let cardBackground = dark.cardBackground
    static let elevatedSurface = dark.elevatedSurface
    static let subtleBorder = dark.subtleBorder
    static let primaryAccent = dark.primaryAccent
    static let secondaryAccent = dark.secondaryAccent
    static let goldAccent = dark.goldAccent
    static let primaryText = dark.primaryText
    static let secondaryText = dark.secondaryText
    static let mutedText = dark.mutedText
    static let success = dark.success
    static let error = dark.error
}
