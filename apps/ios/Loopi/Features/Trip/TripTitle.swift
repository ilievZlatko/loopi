import LoopiCore
import LoopiDesign
import SwiftUI

/// From where to where, in the bar of a page about it. A tap changes it.
struct TripTitle: ToolbarContent {
    let trip: Trip
    /// The bar itself gives long names no size of their own.
    let width: CGFloat
    let edit: () -> Void
    let turn: () -> Void

    var body: some ToolbarContent {
        ToolbarItem(placement: .principal) {
            Button(action: edit) {
                VStack(alignment: .leading, spacing: 0) {
                    Text(.routesFrom(trip.from.title))
                        .textStyle(.noteSemiBold)
                    Text(.routesTo(trip.to.title))
                        .textStyle(.bodyBold)
                }
                .foregroundStyle(.textInk)
                .lineLimit(1)
                .padding(.horizontal, Space.l)
                .frame(width: width, alignment: .leading)
                .frame(minHeight: Size.tap)
                .glass(.sheet, in: .capsule)
                .contentShape(.capsule)
            }
            .buttonStyle(.plain)
            // A bar doesn't grow. A long press shows it large.
            .dynamicTypeSize(...DynamicTypeSize.xLarge)
            .accessibilityShowsLargeContentViewer {
                Text(verbatim: "\(trip.from.title) – \(trip.to.title)")
            }
            .accessibilityHint(Text(.routesChange))
            .id(width)
        }
        ToolbarItem(placement: .topBarTrailing) {
            Button(action: turn) {
                Label {
                    Text(.planTurn)
                } icon: {
                    Image(icon: .arrowsDownUp)
                }
            }
        }
    }
}
