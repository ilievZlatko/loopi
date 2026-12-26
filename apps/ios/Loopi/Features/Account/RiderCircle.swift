import LoopiCore
import LoopiDesign
import SwiftUI

/// Who is logged in: the first letter of their name, else a person.
struct RiderCircle: View {
    let rider: Rider?

    var body: some View {
        ZStack {
            if let initial = rider?.initial {
                Text(verbatim: initial).textStyle(.headingMedium)
            } else {
                IconView(.user, size: 22)
            }
        }
        .foregroundStyle(.textInk)
        .padding(Space.s)
        .frame(minWidth: Size.round, minHeight: Size.round)
        .glass(.clear, in: .circle)
        .accessibilityHidden(true)
    }
}
