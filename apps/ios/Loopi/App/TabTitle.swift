import LoopiDesign
import SwiftUI

/// The big title of a tab, level with the profile circle.
struct TabTitle: View {
    let tab: AppTab

    var body: some View {
        Text(tab.title)
            .textStyle(.titleLarge)
            .foregroundStyle(.textInk)
            .fixedSize()
            // In line with the content below, and level with the circle.
            .padding(.leading, Space.s)
            .padding(.bottom, Space.s)
            .accessibilityAddTraits(.isHeader)
    }
}
