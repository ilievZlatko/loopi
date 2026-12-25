import LoopiDesign
import SwiftUI

struct LicenceRow: View {
    let licence: Licence

    var body: some View {
        HStack(spacing: Space.s) {
            VStack(alignment: .leading, spacing: 2) {
                Text(verbatim: licence.name)
                    .textStyle(.bodySemiBold)
                Text(verbatim: licence.kind)
                    .textStyle(.smallSemiBold)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            IconView(.caretRight, size: 18)
        }
        .padding(.vertical, Space.m)
        .accessibilityElement(children: .combine)
    }
}
