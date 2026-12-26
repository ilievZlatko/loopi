import LoopiDesign
import SwiftUI

/// Says that a vehicle tells its own time, how late it is, and whether it's time
/// to go.
struct LiveStatus: View {
    let minutesLate: Int
    var leaveNow = false

    /// Less than this isn't worth a word, in minutes.
    private static let late = 2

    var body: some View {
        if minutesLate >= Self.late {
            StatusLabel(
                .late, Text(leaveNow ? .statusLateLeave(minutesLate) : .statusLate(minutesLate)))
        } else {
            StatusLabel(.live, Text(leaveNow ? .statusLiveLeave : .statusLive))
        }
    }
}
