import LoopiCore
import LoopiDesign
import SwiftUI

/// A trip the rider wants to start now.
struct TripRequest: Equatable {
    let journey: Journey
    let trip: Trip
    let city: City
    let isFromEndedTimetable: Bool

    /// Much earlier it makes no sense: the phone would follow the rider for hours.
    static func canStart(_ journey: Journey, at now: Date) -> Bool {
        journey.start.timeIntervalSince(now) < 90 * 60 && journey.end > now
    }
}

extension View {
    /// Starts the trip that `request` is set to. It asks first when another one
    /// runs, and for the location when iOS never has.
    func startingTrip(_ request: Binding<TripRequest?>) -> some View {
        modifier(StartingTrip(request: request))
    }
}

private struct StartingTrip: ViewModifier {
    @Binding var request: TripRequest?

    @State private var isAsking = false
    @Environment(TripModel.self) private var trips
    @Environment(RiderLocation.self) private var location

    func body(content: Content) -> some View {
        content
            .onChange(of: request) { _, latest in
                guard latest != nil else { return }
                if trips.live != nil { isAsking = true } else { start() }
            }
            .alert(Text(.tripReplace), isPresented: $isAsking) {
                Button(.tripStart, action: start)
                Button(.actionClose, role: .cancel) { request = nil }
            } message: {
                if let current = trips.live {
                    Text(.tripReplaceText(current.trip.to.title))
                }
            }
    }

    private func start() {
        guard let latest = request else { return }
        request = nil
        Task {
            if location.access == .notAsked { await location.ask() }
            trips.start(
                latest.journey, of: latest.trip, in: latest.city,
                isFromEndedTimetable: latest.isFromEndedTimetable)
        }
    }
}
