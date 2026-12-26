import LoopiCore
import LoopiDesign
import SwiftUI

/// From when an alert applies, and its language when it isn't the rider's.
struct AlertDetails: View {
    let alert: ServiceAlert
    let city: City

    var body: some View {
        WrapLayout(spacing: Space.s) {
            if let start = alert.startName(in: city) {
                part(.calendarBlank, Text(.alertsFrom(start)))
            }
            if let language = alert.foreignLanguage {
                part(.globe, Text(.alertsLanguage(language)))
            }
        }
    }

    private func part(_ icon: Icon, _ words: Text) -> some View {
        HStack(spacing: 5) {
            IconView(icon, size: 16, growsLike: .footnote)
                .foregroundStyle(.textInk)
            words
                .textStyle(.captionSemiBold)
                .foregroundStyle(.textSub)
        }
        .padding(.trailing, Space.s)
    }
}
