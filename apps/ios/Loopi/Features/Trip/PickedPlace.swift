import LoopiAPI
import LoopiCore
import Observation

/// What stands at the point of the map that the rider means.
@MainActor @Observable
final class PickedPlace {
    enum Phase: Equatable {
        case looking
        case found(Place)
        /// The map has no name for it, or we can't ask now. The place is good all
        /// the same.
        case nameless(Coordinate)
        case outside
    }

    private(set) var phase = Phase.looking

    /// Until the map has stood still for a moment.
    private static let pause = Duration.milliseconds(350)

    private let client: LoopiClient

    init(client: LoopiClient) {
        self.client = client
    }

    /// Start it again with every move of the map: the task before is cancelled.
    func look(at point: Coordinate, in city: City) async {
        guard city.area == nil || city.contains(point) else {
            phase = .outside
            return
        }
        phase = .looking
        do {
            try await Task.sleep(for: Self.pause)
            let place = try await client.place(at: point, names: .ofTheApp)
            try Task.checkCancellation()
            // The rider means the point, not the middle of the house it belongs to.
            phase =
                place.map {
                    .found(Place(id: $0.id, name: $0.name, address: $0.address, location: point))
                } ?? .nameless(point)
        } catch let error as LoopiError {
            guard !Task.isCancelled else { return }
            phase = error.isOutsideServiceArea ? .outside : .nameless(point)
        } catch {
            // The map has moved on.
        }
    }
}
