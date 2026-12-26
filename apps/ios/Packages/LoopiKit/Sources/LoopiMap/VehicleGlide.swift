import Foundation
import LoopiCore

/// Lets the vehicles drive from where they stood to where they are now, instead
/// of jumping there.
struct VehicleGlide {
    /// How long a drive takes, in seconds.
    static let duration = 2.0
    /// A vehicle that is farther away has been out of sight, in metres: it would
    /// fly over the houses.
    private static let farthest = 800.0
    /// Nobody sees a shorter drive, in metres.
    private static let shortest = 2.0

    private struct Leg {
        let from: Coordinate
        let to: Coordinate
    }

    private var legs: [Vehicle.ID: Leg] = [:]
    private var startedAt = 0.0

    /// Sends the vehicles on their way. One that is new is simply there.
    mutating func drive(to vehicles: [Vehicle], at now: TimeInterval, isStill: Bool = false) {
        let before = places(at: now)
        startedAt = now
        legs = Dictionary(
            vehicles.map { vehicle in
                let from = before[vehicle.id] ?? vehicle.location
                let metres = from.metres(to: vehicle.location)
                let drives = !isStill && (Self.shortest...Self.farthest).contains(metres)
                return (
                    vehicle.id,
                    Leg(from: drives ? from : vehicle.location, to: vehicle.location)
                )
            }, uniquingKeysWith: { first, _ in first })
    }

    func isDriving(at now: TimeInterval) -> Bool {
        now < startedAt + Self.duration && legs.values.contains { $0.from != $0.to }
    }

    func places(at now: TimeInterval) -> [Vehicle.ID: Coordinate] {
        let time = min(max((now - startedAt) / Self.duration, 0), 1)
        // Starts and stops softly.
        let share = time * time * (3 - 2 * time)
        return legs.mapValues { leg in
            Coordinate(
                latitude: leg.from.latitude + (leg.to.latitude - leg.from.latitude) * share,
                longitude: leg.from.longitude + (leg.to.longitude - leg.from.longitude) * share)
        }
    }
}
