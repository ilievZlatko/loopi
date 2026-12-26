import SwiftUI

/// The minutes left until a live time.
struct MinutesText: View {
    let minutesLeft: Double

    var body: some View {
        let minutes = Int(minutesLeft.rounded(.down))
        if minutes > 0 {
            Text(.timeMinutes(minutes))
                .contentTransition(.numericText(value: Double(-minutes)))
        } else {
            Text(.timeNow)
        }
    }
}
