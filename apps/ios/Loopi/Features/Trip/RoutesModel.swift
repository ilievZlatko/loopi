import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// The ways from one place to another, kept up to date.
@MainActor @Observable
final class RoutesModel {
    enum Phase: Equatable {
        case loading
        case loaded(Journeys)
        case failed(LoopiError)
    }

    struct Ends {
        let start: Coordinate
        let end: Coordinate
    }

    private(set) var phase: Phase
    /// Why the last answer couldn't be renewed. What we have stays on screen.
    private(set) var refreshError: LoopiError?

    /// Our server hears from the vehicles every 15 seconds.
    private static let pause = Duration.seconds(30)

    private let client: LoopiClient

    /// - Parameter known: What another page has just heard.
    init(client: LoopiClient, known: Journeys? = nil) {
        self.client = client
        phase = known.map { .loaded($0) } ?? .loading
    }

    func startOver() {
        phase = .loading
        refreshError = nil
    }

    /// Asks again and again until the task is cancelled.
    /// - Parameter ends: Read each time: the rider moves.
    func keepUpdating(at time: Trip.Time, between ends: () -> Ends?) async {
        while !Task.isCancelled {
            if let ends = ends() { await load(at: time, between: ends) }
            // A place outside the cities doesn't move into one.
            if case .failed(let error) = phase, !error.isTemporary { return }
            try? await Task.sleep(for: Self.pause)
        }
    }

    private func load(at time: Trip.Time, between ends: Ends) async {
        do {
            let answer = try await client.journeys(
                from: ends.start, to: ends.end, at: time, names: .ofTheApp)
            try Task.checkCancellation()
            refreshError = nil
            phase = .loaded(answer)
        } catch let error as LoopiError {
            guard !Task.isCancelled else { return }
            if case .loaded = phase, error.isTemporary {
                refreshError = error
            } else {
                phase = .failed(error)
            }
        } catch {
            // The page has closed, or the rider asks something else.
        }
    }
}
