import LoopiCore
import SwiftUI

struct CityRow: View {
    let city: City

    var body: some View {
        // Side by side, or under each other when the text is large.
        ViewThatFits(in: .horizontal) {
            HStack {
                name
                Spacer()
                status
            }
            VStack(alignment: .leading) {
                name
                status
            }
        }
        .accessibilityElement(children: .combine)
    }

    private var name: some View {
        Text(city.name(in: .ofTheApp))
    }

    private var status: some View {
        HStack {
            Image(systemName: city.isLive ? "dot.radiowaves.left.and.right" : "calendar")
                .accessibilityHidden(true)
            Text(city.isLive ? .statusLive : .statusTimetable)
        }
        .foregroundStyle(.secondary)
    }
}
