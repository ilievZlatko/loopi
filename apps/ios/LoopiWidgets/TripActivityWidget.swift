import ActivityKit
import LoopiCore
import LoopiDesign
import SwiftUI
import WidgetKit

/// The running trip outside the app: on the Lock Screen, in the Dynamic Island,
/// and small on the Watch.
struct TripActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TripActivityAttributes.self) { context in
            TripBanner(look: TripLook(context))
        } dynamicIsland: { context in
            let look = TripLook(context)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading, priority: 1) {
                    IslandLeading(look: look).onIsland()
                }
                DynamicIslandExpandedRegion(.trailing) {
                    IslandTrailing(look: look).onIsland()
                }
                DynamicIslandExpandedRegion(.bottom) {
                    IslandBottom(look: look).onIsland()
                }
            } compactLeading: {
                CompactLeading(look: look).onIsland()
            } compactTrailing: {
                TripMinutes(look: look)
                    .textStyle(.smallBold)
                    .onIsland()
            } minimal: {
                TripMinimal(look: look).onIsland()
            }
            .widgetURL(TripLink.url)
        }
        .supplementalActivityFamilies([.small])
    }
}

extension View {
    /// The island is black in both themes.
    fileprivate func onIsland() -> some View {
        environment(\.colorScheme, .dark)
            .foregroundStyle(.textInk)
            .dynamicTypeSize(...DynamicTypeSize.large)
    }
}
