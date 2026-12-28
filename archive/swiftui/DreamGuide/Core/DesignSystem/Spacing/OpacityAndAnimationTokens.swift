import CoreGraphics
import SwiftUI

/// Centralized opacity scale keeping surface transparency consistent across components.
enum OpacityTokens {
    static let disabled = 0.55
    static let glassMaterial = 0.35
    static let glassFill = 0.68
    static let glassBorderPrimary = 0.35
    static let glassBorderSecondary = 0.35
    static let cardBorder = 0.65
    static let divider = 0.70
    static let tabBarBackground = 0.96
}

/// Centralized animation durations and curves so motion stays subtle and uniform.
enum AnimationTokens {
    static let tabSwitchDuration = 0.2
    static let tabSwitch = Animation.easeInOut(duration: tabSwitchDuration)
}
