import LoopiCore
import LoopiDesign
import SwiftUI

/// One alert with the city's whole text, and its lines.
struct AlertView: View {
    let page: AlertPage

    private var alert: ServiceAlert { page.alert }

    var body: some View {
        CityScreen(name: Text(alert.effect.title)) {
            VStack(alignment: .leading, spacing: Space.s) {
                HStack(alignment: .firstTextBaseline, spacing: Space.m) {
                    IconView(alert.effect.icon, size: 28, growsLike: .title)
                        .alignmentGuide(.firstTextBaseline) { $0[.bottom] - 4 }
                    Text(alert.effect.title)
                        .textStyle(.titlePlace)
                        .accessibilityAddTraits(.isHeader)
                }
                AlertDetails(alert: alert, city: page.city)
            }
            .padding(.horizontal, Space.s)
            VStack(alignment: .leading, spacing: Space.m) {
                ForEach(Array(alert.paragraphs.enumerated()), id: \.offset) { _, paragraph in
                    Text(paragraph)
                        .textStyle(.bodyText)
                        .textSelection(.enabled)
                }
            }
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassCard()
            if !alert.lines.isEmpty {
                LinesHeading(text: .tabLines)
                LineRows(lines: alert.lines, city: page.city, showsMode: true)
            }
            if let address = alert.address {
                SettingsCard {
                    CreditRow(
                        title: String(localized: .alertsMore), source: address.host(),
                        address: address)
                }
            }
        } footer: {
        }
    }
}
