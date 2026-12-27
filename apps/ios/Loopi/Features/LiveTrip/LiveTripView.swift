import LoopiCore
import LoopiDesign
import SwiftUI

/// The running trip, over everything: on the way, "Get off next", another way,
/// and "You're there".
struct LiveTripView: View {
    /// Opens the ways back, once this is closed.
    let planBack: (Trip, City) -> Void

    @Environment(TripModel.self) private var trips

    var body: some View {
        Group {
            if let arrival = trips.arrival {
                ArrivedView(arrival: arrival, planBack: planBack)
            } else if let live = trips.live, let moment = trips.moment {
                if let replan = trips.replan {
                    ReplanView(replan: replan, trip: live.trip, city: live.city)
                } else if let alert = trips.getOff {
                    GetOffView(alert: alert, moment: moment, destination: live.trip.to.title)
                } else {
                    LiveTripScreen(live: live, moment: moment)
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .foregroundStyle(.textInk)
        .sensoryFeedback(.warning, trigger: trips.getOff) { $1 != nil }
        .sensoryFeedback(.success, trigger: trips.arrival?.at) { $1 != nil }
        // Nothing is left to show when the trip ends from somewhere else.
        .onChange(of: trips.live == nil && trips.arrival == nil) { _, isOver in
            if isOver { trips.isOpen = false }
        }
    }
}
