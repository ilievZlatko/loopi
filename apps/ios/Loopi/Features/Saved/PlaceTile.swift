import LoopiDesign
import SwiftUI

/// One of the rider's places: an icon, its name, and how far it is.
struct PlaceTile: View {
    let icon: Icon
    let name: Text
    let detail: Text?

    var body: some View {
        VStack(spacing: 2) {
            IconView(icon, size: 26, growsLike: .title3)
                .padding(.bottom, Space.xs)
            name
                .textStyle(.smallBold)
            // Its place stays free, so that the names stand level.
            (detail ?? Text(verbatim: " "))
                .textStyle(.captionSemiBold)
                .foregroundStyle(.textSub)
        }
        .lineLimit(1)
        .padding(.horizontal, Space.xs)
        .padding(.vertical, Space.m)
        .frame(maxWidth: .infinity, minHeight: 104)
        .glass(.card, in: .rect(cornerRadius: 26))
        .accessibilityElement(children: .combine)
    }
}
