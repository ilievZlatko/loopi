import LoopiDesign
import SwiftUI

/// The number of the line and where it goes, with a button that turns it round.
struct LineTitle: View {
    let line: String
    let destination: String
    /// `nil` for a line that has one way only.
    let turn: (() -> Void)?

    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        HStack(spacing: Space.m) {
            let layout =
                textSize.isAccessibilitySize
                ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.xs))
                : AnyLayout(HStackLayout(spacing: Space.m))
            layout {
                LineNumber(line, on: .title)
                Text(.mapVehicleTo(destination))
                    .textStyle(.titlePlace)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(.nowDepartureLabel(line, destination)))
            .accessibilityAddTraits(.isHeader)
            .frame(maxWidth: .infinity, alignment: .leading)
            if let turn {
                Button(action: turn) {
                    Label {
                        Text(.lineTurn)
                    } icon: {
                        IconView(.arrowsDownUp, size: 22)
                    }
                }
                .buttonStyle(.round)
            }
        }
        .padding(.leading, Space.s)
    }
}
