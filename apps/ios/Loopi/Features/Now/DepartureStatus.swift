import LoopiCore
import LoopiDesign
import SwiftUI

/// How sure the time is, how late the vehicle is, and whether it's time to go.
struct DepartureStatus: View {
    let departure: Departure
    var leaveNow = false

    var body: some View {
        switch departure.certainty {
        case .scheduled:
            StatusLabel(.timetable, Text(.statusTimetable))
        case .estimated:
            StatusLabel(.estimated, Text(.statusEstimated))
        case .live:
            LiveStatus(minutesLate: departure.minutesLate, leaveNow: leaveNow)
        }
    }
}
