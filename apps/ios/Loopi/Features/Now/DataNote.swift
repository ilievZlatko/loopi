import LoopiCore
import LoopiDesign
import SwiftUI

/// What is wrong with all the times on the screen: the worst thing only.
struct DataNote: View {
    let city: City
    let answer: NearbyDepartures
    let refreshError: LoopiError?

    var body: some View {
        let since = answer.at.clockTime(in: city.timeZone)
        if refreshError == .offline {
            NoteView(icon: .wifiSlash, text: Text(.nowDataOffline(since)))
        } else if refreshError != nil {
            NoteView(icon: .warningFill, text: Text(.nowDataStuck(since)))
        } else if answer.isFromEndedTimetable {
            NoteView(icon: .warningFill, text: Text(.nowDataEnded))
        } else if !city.isLive, !answer.hasLiveTimes {
            NoteView(icon: .clockFill, text: Text(.nowDataTimetable))
        }
    }
}
