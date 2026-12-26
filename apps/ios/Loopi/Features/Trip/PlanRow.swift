import LoopiCore
import LoopiDesign
import SwiftUI

/// A place to choose: its name, what we know about it, and how far it is.
struct PlanRow: View {
    enum Detail {
        case words(String)
        case status(StatusLabel.Status, String)
    }

    let place: TripPlace
    let detail: Detail?
    let end: Text?

    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        HStack(spacing: Space.m) {
            IconView(place.icon, size: 22)
            VStack(alignment: .leading, spacing: 2) {
                Text(verbatim: place.title)
                    .textStyle(.bodyBold)
                switch detail {
                case .words(let words):
                    Text(verbatim: words)
                        .textStyle(.captionSemiBold)
                        .foregroundStyle(.textSub)
                case .status(let status, let words):
                    StatusLabel(status, Text(verbatim: words))
                case nil:
                    EmptyView()
                }
                // Beside the name it would leave too little room for long words.
                if textSize.isAccessibilitySize { distance }
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            if !textSize.isAccessibilitySize { distance }
        }
        .padding(.vertical, Space.m)
        .frame(minHeight: 56)
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
    }

    private var distance: some View {
        end?
            .textStyle(.bodyBold)
            .fixedSize()
    }
}
