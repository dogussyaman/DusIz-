import Foundation

extension Date {
    /// Formats a date using the user's current locale in a readable medium style.
    func formattedMedium(locale: Locale = .current) -> String {
        let formatter = DateFormatter()
        formatter.locale = locale
        formatter.dateStyle = .medium
        formatter.timeStyle = .none
        return formatter.string(from: self)
    }
}
