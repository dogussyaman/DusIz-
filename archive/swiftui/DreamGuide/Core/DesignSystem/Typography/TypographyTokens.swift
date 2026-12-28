import SwiftUI

/// Centralized typography scale built on Apple's SF Pro system fonts.
/// Supports Turkish diacritics and Dynamic Type scaling automatically.
enum TypographyTokens {
    static let display = Font.system(.largeTitle, design: .default, weight: .semibold)
    static let title1 = Font.system(.title, design: .default, weight: .semibold)
    static let title2 = Font.system(.title2, design: .default, weight: .semibold)
    static let title3 = Font.system(.title3, design: .default, weight: .medium)
    static let headline = Font.system(.headline, design: .default, weight: .semibold)
    static let body = Font.system(.body, design: .default, weight: .regular)
    static let bodyEmphasis = Font.system(.body, design: .default, weight: .medium)
    static let callout = Font.system(.callout, design: .default, weight: .regular)
    static let subheadline = Font.system(.subheadline, design: .default, weight: .regular)
    static let footnote = Font.system(.footnote, design: .default, weight: .regular)
    static let caption = Font.system(.caption, design: .default, weight: .medium)
    static let badge = Font.system(.caption2, design: .default, weight: .semibold)
}
