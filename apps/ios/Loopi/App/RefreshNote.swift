import LoopiCore
import LoopiDesign
import SwiftUI

/// Says that what is on the screen couldn't be renewed, and how old it is.
struct RefreshNote: View {
    let error: LoopiError
    /// When we got what is on the screen.
    let since: Date
    let city: City
    /// The words when we have a connection and still no answer.
    var stuck: (String) -> LocalizedStringResource = { .nowDataStuck($0) }

    var body: some View {
        let since = since.pastTime(in: city.zone)
        NoteView(
            icon: error == .offline ? .wifiSlash : .warningFill,
            text: Text(error == .offline ? .nowDataOffline(since) : stuck(since)))
    }
}
