import Foundation

@MainActor
final class DreamEntryViewModel: ObservableObject {
    @Published var draft = DreamDraft()
    @Published var noticeMessage: String?

    func explainNotYetAvailable() {
        noticeMessage = AppError.featureNotImplemented(
            feature: String(localized: "dreamEntry.featureName")
        ).localizedDescription
    }
}
