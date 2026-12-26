import LoopiDesign
import SwiftUI

/// We can't start where the rider is: they have to say from where.
struct NoStart: View {
    let title: LocalizedStringResource
    let text: LocalizedStringResource
    let choose: () -> Void

    var body: some View {
        EmptyScreen(icon: .compassFill, title: Text(title), text: text) {
            Button(.routesStart, action: choose)
                .buttonStyle(.main)
        }
    }
}
