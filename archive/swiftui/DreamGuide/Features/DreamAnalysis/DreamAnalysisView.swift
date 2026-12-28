import SwiftUI

struct DreamAnalysisView: View {
    @Environment(\.appTheme) private var theme
    let dreamId: UUID

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: SpacingTokens.lg) {
                EmptyStateView(
                    systemImage: "sparkles.rectangle.stack",
                    title: String(localized: "analysis.placeholderTitle"),
                    message: String(localized: "analysis.placeholderMessage")
                )

                CustomCard {
                    VStack(alignment: .leading, spacing: SpacingTokens.xs) {
                        Text("analysis.plannedSectionsTitle")
                            .font(TypographyTokens.headline)
                            .foregroundStyle(theme.colors.primaryText)
                        Text("analysis.plannedSectionsBody")
                            .font(TypographyTokens.subheadline)
                            .foregroundStyle(theme.colors.secondaryText)
                    }
                }

                CustomCard(padding: SpacingTokens.sm) {
                    Text(AppConstants.Legal.interpretationDisclaimer)
                        .font(TypographyTokens.footnote)
                        .foregroundStyle(theme.colors.goldAccent)
                }
            }
            .padding(SpacingTokens.md)
            .padding(.bottom, ComponentMetrics.tabBarHeight + SpacingTokens.xl)
        }
        .appScreenBackground()
        .navigationTitle(Text("analysis.navTitle"))
        .navigationBarTitleDisplayMode(.inline)
    }
}

#Preview {
    NavigationStack {
        DreamAnalysisView(dreamId: PreviewFixtures.sampleDreamId)
    }
}
