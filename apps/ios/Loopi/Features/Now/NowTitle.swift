import LoopiCore
import LoopiDesign
import SwiftUI

/// The name of the stop where the title of the screen is. A tap shows the others.
struct NowTitle: ToolbarContent {
    let stop: Stop?
    /// The bar itself gives a long name no size of its own.
    let width: CGFloat
    let choose: () -> Void

    var body: some ToolbarContent {
        let title = ToolbarItem(placement: .topBarLeading) {
            if let stop {
                Button(action: choose) {
                    StopName(name: stop.name)
                        .frame(width: width, alignment: .leading)
                }
                .buttonStyle(.plain)
                .accessibilityHint(Text(.nowStopHint))
                .accessibilityAddTraits(.isHeader)
            } else {
                TabTitle(tab: .now)
            }
        }
        if #available(iOS 26, *) {
            title.sharedBackgroundVisibility(.hidden)
        } else {
            title
        }
    }
}
