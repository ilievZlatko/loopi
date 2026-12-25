import LoopiDesign
import SwiftUI

/// What a setting is called and what it's set to.
struct SettingsRow: View {
    private let icon: Icon
    private let title: LocalizedStringResource
    private let value: Text?
    private let leadsOut: Bool

    @Environment(\.dynamicTypeSize) private var textSize

    /// - Parameter leadsOut: the row opens another app.
    init(
        _ icon: Icon, _ title: LocalizedStringResource, value: Text? = nil, leadsOut: Bool = false
    ) {
        self.icon = icon
        self.title = title
        self.value = value
        self.leadsOut = leadsOut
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
            IconView(leadsOut ? .arrowSquareOut : .caretRight, size: 18)
                .padding(.leading, -Space.s)
        }
        .padding(.vertical, 17)
        .accessibilityElement(children: .combine)
    }
}
