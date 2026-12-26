import LoopiDesign
import SwiftUI

/// The number of a line and where it goes.
struct LineHeading: View {
    let line: String
    let destination: String

    var body: some View {
        HStack(spacing: Space.m) {
            LineNumber(line)
            Text(.mapVehicleTo(destination))
                .textStyle(.rowBold)
                .lineLimit(3)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(.nowDepartureLabel(line, destination)))
        .accessibilityAddTraits(.isHeader)
    }
}
