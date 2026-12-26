import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// How long it takes to the rider's places if they go now.
@MainActor @Observable
final class TravelTimes {
    /// In minutes, by the best journey. None for a place we can't say it for.
    private(set) var minutes: [SavedPlace.ID: Int] = [:]

    /// Nearer than this nobody takes a bus, in metres.
    static let nearby = 300.0
    /// Later than this it isn't a journey for now: the first one of the morning.
    private static let longest = 120
    private static let pause = Duration.seconds(120)

    private let client: LoopiClient

    init(client: LoopiClient) {
        self.client = client
    }

    /// Asks again and again until the task is cancelled.
    func keepUpdating(_ places: [SavedPlace], from rider: () -> Coordinate?) async {
        while !Task.isCancelled {
            for place in places {
                guard let position = rider() else {
                    minutes = [:]
                    return
                }
                let time = await time(from: position, to: place)
                if Task.isCancelled { return }
                minutes[place.id] = time
            }
            try? await Task.sleep(for: Self.pause)
        }
    }

    private func time(from position: Coordinate, to place: SavedPlace) async -> Int? {
        guard position.metres(to: place.location) > Self.nearby,
            let arrival = try? await client.arrival(from: position, to: place.location)
        else { return nil }
        let minutes = Int((arrival.timeIntervalSinceNow / 60).rounded(.up))
        return (1...Self.longest).contains(minutes) ? minutes : nil
    }
}
