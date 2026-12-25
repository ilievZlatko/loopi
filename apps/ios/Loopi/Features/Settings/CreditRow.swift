import LoopiDesign
import SwiftUI

/// Whom something comes from, with a link to them.
struct CreditRow: View {
    let title: String
    var source: String?
    let address: URL?

    var body: some View {
        if let address {
            Link(destination: address) { row }
        } else {
            row
        }
    }

    private var row: some View {
        HStack(spacing: Space.s) {
            VStack(alignment: .leading, spacing: 2) {
                Text(verbatim: title)
                    .textStyle(.bodySemiBold)
                if let source {
                    Text(verbatim: source)
                        .textStyle(.smallSemiBold)
                        .foregroundStyle(.textSub)
                }
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            if address != nil { IconView(.arrowSquareOut, size: 18) }
        }
        .padding(.vertical, Space.m)
        .accessibilityElement(children: .combine)
    }
}
