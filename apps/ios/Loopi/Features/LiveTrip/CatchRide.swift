import LoopiCore
import SwiftUI

/// One vehicle that the rider wants to catch at a stop.
struct CatchRide: Identifiable, Hashable {
    let departure: Departure
    let stop: Stop
    /// The ids of the stop that we know.
    let pole: [Stop.ID]
    let city: City

    var id: String { departure.id }
}

extension CatchRide {
    /// A live vehicle, at a stop that lies ahead of it.
    init(_ vehicle: Vehicle, at call: VehicleRide.Call, in city: City) {
        self.init(
            departure: Departure(
                tripID: vehicle.tripID, lineID: vehicle.lineID, line: vehicle.line,
                mode: vehicle.mode, destination: vehicle.destination, time: call.time,
                scheduledTime: call.scheduledTime, certainty: call.certainty,
                seenAt: vehicle.seenAt, vehicleID: vehicle.id),
            stop: call.stop, pole: [call.stop.id], city: city)
    }
}

extension View {
    /// Asks where the rider gets off, then starts the trip.
    func catching(_ ride: Binding<CatchRide?>) -> some View {
        modifier(Catching(ride: ride))
    }
}

private struct Catching: ViewModifier {
    @Binding var ride: CatchRide?

    /// Starts once the sheet is gone: two screens can't open at once.
    @State private var chosen: TripRequest?
    @State private var request: TripRequest?

    func body(content: Content) -> some View {
        content
            .sheet(item: $ride) {
                request = chosen
                chosen = nil
            } content: { ride in
                CatchView(ride: ride) { chosen = $0 }
                    .limitedTextSize()
            }
            .startingTrip($request)
    }
}
