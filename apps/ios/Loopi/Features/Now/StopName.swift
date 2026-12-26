import LoopiDesign
import SwiftUI

/// A stop's name, with the arrow that says there are more. A long one gets
/// smaller letters and a second line before it is cut.
struct StopName: View {
    let name: String

    var body: some View {
        ViewThatFits(in: .horizontal) {
            row(Text(name).textStyle(.titlePlace).lineLimit(1))
            row(Text(name).textStyle(.headingMedium).lineLimit(1))
            row(Text(name).textStyle(.bodySemiBold).lineLimit(2))
        }
        .multilineTextAlignment(.leading)
        .foregroundStyle(.textInk)
        .padding(.leading, Space.s)
        .frame(minHeight: Size.tap)
        .contentShape(.rect)
    }

    private func row(_ name: some View) -> some View {
        HStack(spacing: Space.s) {
            name
            IconView(.caretDown, size: 20, growsLike: .title)
        }
    }
}
