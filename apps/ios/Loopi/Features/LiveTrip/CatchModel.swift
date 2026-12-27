import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// Where one vehicle goes after the rider's stop.
@MainActor @Observable
final class CatchModel {
    enum Phase {
        case loading
        /// With every id of the rider's stop on that line.
        case loaded(LineDay, LineDirection, [Stop.ID], VehicleRide?)
        /// It ends at the rider's stop, or the timetable doesn't say where it goes.
        case nowhere
        case failed(LoopiError)
    }

    private(set) var phase = Phase.loading

    private let client: LoopiClient

    init(client: LoopiClient) {
        self.client = client
    }

    func load(_ ride: CatchRide) async {
        phase = .loading
        do {
            let line = try await client.line(ride.departure.lineID, in: .ofTheApp)
            var latest: VehicleRide?
            if let id = ride.departure.vehicleID {
                // Without it the timetable says when the rider is there.
                latest = try? await client.ride(of: id, in: .ofTheApp)
            }
            try Task.checkCancellation()
            let pole = ride.pole + line.poleIDs(of: ride.stop)
            guard let direction = line.direction(of: ride.departure, at: pole),
                !direction.stops(after: pole).isEmpty
            else {
                phase = .nowhere
                return
            }
            phase = .loaded(line, direction, pole, latest)
        } catch let error as LoopiError {
            if !Task.isCancelled { phase = .failed(error) }
        } catch {
            // The sheet has closed.
        }
    }
}
