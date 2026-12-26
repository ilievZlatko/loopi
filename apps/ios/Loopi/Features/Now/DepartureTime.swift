import LoopiCore
import SwiftUI

/// Minutes when we know where the vehicle is, the clock when it's only the
/// timetable's word.
struct DepartureTime: View {
    let departure: Departure
    let now: Date
    let timeZone: String

    var body: some View {
        if departure.certainty == .scheduled {
            Text(departure.time.clockTime(in: timeZone, isShort: true))
        } else {
            MinutesText(minutesLeft: departure.minutesLeft(at: now))
        }
    }
}
