import LoopiDesign
import SwiftUI

/// The big title above a screen's content.
struct ScreenTitle: View {
    private let title: Text

    init(_ title: Text) {
        self.title = title
    }

    var body: some View {
        title
            .textStyle(.titleLarge)
            .accessibilityAddTraits(.isHeader)
            .padding(.horizontal, Space.s)
    }
}
