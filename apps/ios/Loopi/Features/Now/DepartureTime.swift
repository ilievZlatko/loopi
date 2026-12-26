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
            let minutes = Int(departure.minutesLeft(at: now).rounded(.down))
            if minutes > 0 {
                Text(.timeMinutes(minutes))
                    .contentTransition(.numericText(value: Double(-minutes)))
            } else {
                Text(.timeNow)
            }
        }
    }
}
