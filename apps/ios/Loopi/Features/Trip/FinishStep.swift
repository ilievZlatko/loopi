import LoopiCore
import LoopiDesign
import SwiftUI

/// Where the journey ends.
struct FinishStep: View {
    let name: String
    let time: Date
    let city: City
    let clock: CGFloat

    var body: some View {
        StepRow(clock: clock, start: time.clockTime(in: city.timeZone)) {
            IconView(.flagCheckeredFill, size: 24)
                .frame(maxHeight: .infinity, alignment: .top)
                .padding(.top, JourneyRail.end - 12)
        } words: {
            Text(verbatim: name)
                .textStyle(.rowBold)
                .accessibilityLabel(
                    Text(.routeHeader(name, time.clockTime(in: city.timeZone))))
        }
    }
}
