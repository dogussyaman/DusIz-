import SwiftUI

struct AvatarView: View {
    @Environment(\.appTheme) private var theme

    let displayName: String?
    var imageURL: URL?
    var size: CGFloat = ComponentMetrics.avatarMedium

    private var initials: String {
        guard let displayName, !displayName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            return "?"
        }
        let parts = displayName.split(separator: " ")
        let letters = parts.prefix(2).compactMap(\.first).map(String.init)
        return letters.joined().uppercased()
    }

    var body: some View {
        Group {
            if let imageURL {
                AsyncImage(url: imageURL) { image in
                    image
                        .resizable()
                        .scaledToFill()
                } placeholder: {
                    fallbackView
                }
            } else {
                fallbackView
            }
        }
        .frame(width: size, height: size)
        .clipShape(Circle())
        .overlay(
            Circle()
                .stroke(theme.colors.subtleBorder, lineWidth: ComponentMetrics.borderWidth)
        )
    }

    private var fallbackView: some View {
        ZStack {
            theme.colors.elevatedSurface
            Text(initials)
                .font(TypographyTokens.headline)
                .foregroundStyle(theme.colors.secondaryAccent)
        }
    }
}

#Preview {
    HStack(spacing: SpacingTokens.md) {
        AvatarView(displayName: "Ayşe Yılmaz", size: ComponentMetrics.avatarSmall)
        AvatarView(displayName: "Ayşe Yılmaz", size: ComponentMetrics.avatarMedium)
        AvatarView(displayName: nil, size: ComponentMetrics.avatarLarge)
    }
    .padding(SpacingTokens.md)
    .appScreenBackground()
}
