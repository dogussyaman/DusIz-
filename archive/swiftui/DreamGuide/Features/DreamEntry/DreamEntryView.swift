import SwiftUI

struct DreamEntryView: View {
    @Environment(\.appTheme) private var theme
    @EnvironmentObject private var coordinator: AppCoordinator
    @StateObject private var viewModel = DreamEntryViewModel()

    var isPresentedModally = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: SpacingTokens.lg) {
                CustomNavigationHeader(
                    title: String(localized: "dreamEntry.title"),
                    subtitle: String(localized: "dreamEntry.subtitle")
                )

                CustomCard {
                    VStack(spacing: SpacingTokens.md) {
                        CustomTextField(
                            label: String(localized: "dreamEntry.draftTitleLabel"),
                            placeholder: String(localized: "dreamEntry.draftTitlePlaceholder"),
                            text: $viewModel.draft.title
                        )
                        CustomTextEditor(
                            label: String(localized: "dreamEntry.draftContentLabel"),
                            placeholder: String(localized: "dreamEntry.draftContentPlaceholder"),
                            text: $viewModel.draft.content
                        )
                    }
                }

                if let noticeMessage = viewModel.noticeMessage {
                    CustomCard(padding: SpacingTokens.sm) {
                        Text(noticeMessage)
                            .font(TypographyTokens.footnote)
                            .foregroundStyle(theme.colors.goldAccent)
                    }
                }

                VStack(spacing: SpacingTokens.sm) {
                    SecondaryButton(
                        title: String(localized: "dreamEntry.checkAnalysisStatus"),
                        systemImage: "wand.and.stars"
                    ) {
                        viewModel.explainNotYetAvailable()
                    }
                    if !isPresentedModally {
                        SecondaryButton(
                            title: String(localized: "dreamEntry.openAnalysisSkeleton"),
                            systemImage: "doc.text.magnifyingglass"
                        ) {
                            coordinator.navigate(to: .dreamAnalysis(dreamId: UUID()))
                        }
                    }
                }

                Text(AppConstants.Legal.interpretationDisclaimer)
                    .font(TypographyTokens.footnote)
                    .foregroundStyle(theme.colors.mutedText)
            }
            .padding(SpacingTokens.md)
            .padding(.bottom, ComponentMetrics.tabBarHeight + SpacingTokens.xl)
        }
        .appScreenBackground()
        .toolbar(isPresentedModally ? .visible : .hidden, for: .navigationBar)
    }
}

#Preview {
    NavigationStack {
        DreamEntryView()
    }
    .environmentObject(AppCoordinator())
}
