import LoopiDesign
import SwiftUI

/// What a setting is called and what it's set to.
struct SettingsRow: View {
    private let icon: Icon
    private let title: LocalizedStringResource
    private let value: Text?
    private let sign: Icon?

    @Environment(\.dynamicTypeSize) private var textSize

    /// - Parameter sign: Where the row leads: to a page, out of the app, or
    ///   nowhere (`nil`) when it does something at once.
    init(
        _ icon: Icon, _ title: LocalizedStringResource, value: Text? = nil,
        sign: Icon? = .caretRight
    ) {
        self.icon = icon
        self.title = title
        self.value = value
        self.sign = sign
    }

    var body: some View {
        // Side by side there's no room for two large words.
        let words =
            textSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0))
            : AnyLayout(HStackLayout(spacing: Space.s))
        HStack(spacing: Space.l) {
            IconView(icon)
            words {
                Text(title)
                    .textStyle(.bodySemiBold)
                    .frame(maxWidth: .infinity, alignment: .leading)
                value?
                    .textStyle(.smallSemiBold)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.leading)
            if let sign {
                IconView(sign, size: 18)
                    .padding(.leading, -Space.s)
            }
        }
        .padding(.vertical, 17)
        .accessibilityElement(children: .combine)
    }
}
