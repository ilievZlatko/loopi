import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// The way of the line that the map shows, with the vehicle that the rider
/// follows or with all of the line's.
@MainActor @Observable
final class RouteModel {
    private(set) var direction: LineDirection?
    /// The followed vehicle as we last saw it, also when it isn't live any more.
    private(set) var ride: VehicleRide?
    /// Those of a whole line.
    private(set) var vehicles: [Vehicle] = []
    /// Why there's no new answer. What we have stays.
    private(set) var error: LoopiError?
    /// Whether the followed vehicle has stopped telling where it is.
    private(set) var isGone = false

    private static let pause = Duration.seconds(15)

    private let client: LoopiClient
    private var choice: MapChoice?
    private var line: LineDay?

    init(client: LoopiClient) {
        self.client = client
    }

    /// Keeps up with the choice until the task is cancelled.
    func follow(_ latest: MapChoice?) async {
        if latest != choice { forget(for: latest) }
        while !Task.isCancelled {
            do {
                switch latest {
                case nil, .stop: return
                case .vehicle(let chosen): try await update(chosen)
                case .line(let chosen): try await update(chosen)
                }
                error = nil
            } catch let latest as LoopiError where latest.isNoVehicle {
                isGone = true
                error = nil
            } catch let latest as LoopiError {
                error = latest
            } catch {
                return
            }
            try? await Task.sleep(for: Self.pause)
        }
    }

    private func forget(for latest: MapChoice?) {
        choice = latest
        if line?.line.id != latest?.lineID { line = nil }
        direction = nil
        ride = nil
        vehicles = []
        error = nil
        isGone = false
    }

    private func update(_ chosen: MapChoice.Ride) async throws {
        let latest = try await client.ride(of: chosen.vehicleID, in: .ofTheApp)
        try Task.checkCancellation()
        ride = latest
        isGone = false
        try await show(chosen.lineID, latest.vehicle.direction)
    }

    private func update(_ chosen: MapChoice.Way) async throws {
        try await show(chosen.line.id, chosen.direction)
        let latest = try await client.vehicles(
            of: chosen.line.id, direction: chosen.direction, in: .ofTheApp)
        try Task.checkCancellation()
        vehicles = latest.live
    }

    private func show(_ id: Line.ID, _ way: LineDirection.ID) async throws {
        if line?.line.id != id {
            let answer = try await client.line(id, in: .ofTheApp)
            try Task.checkCancellation()
            line = answer
        }
        let latest = line?.directions.first { $0.id == way }
        if latest != direction { direction = latest }
    }
}
