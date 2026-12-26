import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// What a search for an address finds.
@MainActor @Observable
final class PlaceSearchModel {
    enum Phase: Equatable {
        /// Too few letters to look for.
        case waiting
        case searching
        case found([Place])
        case failed(LoopiError)
    }

    private(set) var phase = Phase.waiting

    /// The API needs at least two letters and takes no more than a hundred.
    private static let lengths = 2...100
    /// Until the rider stops typing for a moment.
    private static let pause = Duration.milliseconds(300)

    private let client: LoopiClient

    init(client: LoopiClient) {
        self.client = client
    }

    /// Start it again with every letter: the task before is cancelled.
    func search(_ words: String, in city: City, near rider: Coordinate?) async {
        let words = words.trimmingCharacters(in: .whitespacesAndNewlines)
        guard words.count >= Self.lengths.lowerBound else {
            phase = .waiting
            return
        }
        // What was found for fewer letters stays until there is something better.
        if case .found = phase {} else { phase = .searching }
        do {
            try await Task.sleep(for: Self.pause)
            let places = try await client.places(
                matching: String(words.prefix(Self.lengths.upperBound)), in: city.id, near: rider,
                names: .ofTheApp)
            try Task.checkCancellation()
            phase = .found(places)
        } catch let error as LoopiError {
            if !Task.isCancelled { phase = .failed(error) }
        } catch {
            // The next letter has come.
        }
    }
}
