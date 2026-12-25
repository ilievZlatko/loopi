import LoopiCore
import LoopiDesign
import SwiftUI

struct CityRow: View {
    let city: City

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(city.name(in: .ofTheApp))
                .textStyle(.headingSmall)
            StatusLabel(
                city.isLive ? .live : .timetable,
                Text(city.isLive ? .cityLive : .cityTimetable))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.vertical, Space.l)
        .accessibilityElement(children: .combine)
    }
}
