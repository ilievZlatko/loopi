import Foundation
import LoopiCore
import LoopiDesign
import SwiftUI
import WidgetKit

/// What the activity can still say. Without updates from the app the times are
/// the last ones we knew, and minutes would be wrong: then only the clock shows.
struct TripLook {
    let trip: TripGlance
    let isStale: Bool
    let sentAt: Date

    init(_ context: ActivityViewContext<TripActivityAttributes>) {
        trip = context.state.trip
        isStale = context.isStale && context.state.trip.kind != .arrived
        sentAt = context.state.sentAt
    }

    var isLive: Bool { trip.isLive && !isStale }

    var time: LocalizedStringResource {
        guard isStale, trip.kind == .ride || trip.kind == .getOffNext else { return trip.time }
        return .tripGetOffAbout(trip.clock(trip.until))
    }

    /// The next stop is only true for a short time.
    var next: LocalizedStringResource? {
        isStale && trip.kind == .ride ? nil : trip.next
    }

    var status: (kind: StatusLabel.Status, words: LocalizedStringResource)? {
        guard trip.hasRide, trip.kind != .arrived else { return nil }
        if isStale { return (.timetable, .tripStale(trip.clock(trip.heardAt ?? sentAt))) }
        return trip.status
    }
}
