import LoopiCore
import LoopiDesign
import SwiftUI

/// How sure the time is, how late the vehicle is, and whether it's time to go.
struct DepartureStatus: View {
    let departure: Departure
    let leaveNow: Bool

    /// Less than this isn't worth a word, in minutes.
    private static let late = 2

    var body: some View {
        let minutesLate = departure.minutesLate
        switch departure.certainty {
        case .scheduled:
            StatusLabel(.timetable, Text(.statusTimetable))
        case .estimated:
            StatusLabel(.estimated, Text(.statusEstimated))
        case .live where minutesLate >= Self.late:
            StatusLabel(
                .late, Text(leaveNow ? .statusLateLeave(minutesLate) : .statusLate(minutesLate)))
        case .live:
            StatusLabel(.live, Text(leaveNow ? .statusLiveLeave : .statusLive))
        }
    }
}
