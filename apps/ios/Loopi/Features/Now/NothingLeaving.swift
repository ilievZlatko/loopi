import LoopiCore
import LoopiDesign
import SwiftUI

/// Nothing leaves within the hour: the next ones, whenever they come.
struct NothingLeaving: View {
    let stop: NearbyStop
    let now: Date
    let timeZone: String

    var body: some View {
        VStack(spacing: Space.xl) {
            VehicleOrb(.bus, isLive: false, diameter: 150)
            VStack(spacing: Space.s) {
                Text(isNight ? .nowAsleepTitle : .nowQuietTitle)
                    .textStyle(.titlePlace)
                    .accessibilityAddTraits(.isHeader)
                message
                    .textStyle(.bodyText)
                    .foregroundStyle(.textSub)
            }
            .multilineTextAlignment(.center)
            if !next.isEmpty {
                DepartureCard(departures: next, timeZone: timeZone)
            }
        }
        .frame(maxWidth: .infinity)
    }

    private var next: [Departure] { Array(stop.departures.prefix(3)) }

    private var message: Text {
        guard let first = next.first else { return Text(.nowNoneText(stop.stop.name)) }
        return Text(
            .nowNextText(stop.stop.name, first.line, first.time.clockTime(in: timeZone)))
    }

    private var isNight: Bool {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: timeZone) ?? .current
        let hour = calendar.component(.hour, from: now)
        return hour >= 22 || hour < 5
    }
}
