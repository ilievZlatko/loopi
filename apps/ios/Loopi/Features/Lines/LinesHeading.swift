import LoopiDesign
import SwiftUI

/// What stands above a card of lines or stops.
struct LinesHeading: View {
    let text: LocalizedStringResource

    var body: some View {
        Text(text)
            .textStyle(.rowBold)
            .accessibilityAddTraits(.isHeader)
            .padding(.leading, Space.s)
            .padding(.top, Space.xs)
    }
}
