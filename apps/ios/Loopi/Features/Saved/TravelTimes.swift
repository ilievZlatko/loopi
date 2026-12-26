import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// How long it takes to some places if the rider goes now.
@MainActor @Observable
final class TravelTimes {
    struct Time: Equatable {
        /// Until the rider is there, with the wait.
        let minutes: Int
        /// What they take first. `nil` for a way on foot.
        let ride: JourneyRide?
    }

    /// By the best journey. None for a place we can't say it for.
    private(set) var known: [Coordinate: Time] = [:]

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
    func keepUpdating(_ places: [Coordinate], from rider: () -> Coordinate?) async {
        while !Task.isCancelled {
            for place in places {
                guard let position = rider() else {
                    known = [:]
                    return
                }
                let time = await time(from: position, to: place)
                if Task.isCancelled { return }
                known[place] = time
            }
            try? await Task.sleep(for: Self.pause)
        }
    }

    private func time(from position: Coordinate, to place: Coordinate) async -> Time? {
        guard position.metres(to: place) > Self.nearby,
            let answer = try? await client.journeys(from: position, to: place, names: .ofTheApp),
            let best = answer.all.first
        else { return nil }
        let minutes = Int((best.end.timeIntervalSinceNow / 60).rounded(.up))
        guard (1...Self.longest).contains(minutes) else { return nil }
        return Time(minutes: minutes, ride: best.rides.first)
    }
}
