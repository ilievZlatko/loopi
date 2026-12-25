import LoopiCore
import LoopiDesign
import SwiftUI

/// Whom the data and the app's parts come from, as their licences ask.
struct SourcesView: View {
    var body: some View {
        SettingsScreen(title: Text(.settingsSources)) {
            heading(.sourcesData)
            CitiesLoader { cities in
                SettingsCard {
                    ForEach(cities) { city in
                        if city.id != cities.first?.id { RowLine() }
                        CreditRow(
                            title: city.name(in: .ofTheApp), source: city.credit.name,
                            address: city.credit.address)
                    }
                }
            }
            heading(.tabMap)
                .padding(.top, Space.s)
            SettingsCard {
                ForEach(MapSource.allCases, id: \.self) { source in
                    if source != MapSource.allCases.first { RowLine() }
                    CreditRow(title: source.name, address: source.address)
                }
            }
            heading(.sourcesApp)
                .padding(.top, Space.s)
            SettingsCard {
                ForEach(Licence.allCases, id: \.self) { licence in
                    if licence != Licence.allCases.first { RowLine() }
                    NavigationLink(value: SettingsPage.licence(licence)) {
                        LicenceRow(licence: licence)
                    }
                }
            }
        }
    }

    private func heading(_ title: LocalizedStringResource) -> some View {
        Text(title)
            .textStyle(.bodyBold)
            .accessibilityAddTraits(.isHeader)
            .padding(.horizontal, Space.s)
    }
}
