import LoopiCore
import LoopiDesign
import SwiftUI

/// Who publishes a city's timetable, with a link to them.
struct CreditRow: View {
    let city: City

    var body: some View {
        if let address = city.credit.address {
            Link(destination: address) { row(leadsOut: true) }
        } else {
            row(leadsOut: false)
        }
    }

    private func row(leadsOut: Bool) -> some View {
        HStack(spacing: Space.s) {
            VStack(alignment: .leading, spacing: 2) {
                Text(city.name(in: .ofTheApp))
                    .textStyle(.bodySemiBold)
                Text(city.credit.name)
                    .textStyle(.smallSemiBold)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            if leadsOut { IconView(.arrowSquareOut, size: 18) }
        }
        .padding(.vertical, Space.m)
        .accessibilityElement(children: .combine)
    }
}
