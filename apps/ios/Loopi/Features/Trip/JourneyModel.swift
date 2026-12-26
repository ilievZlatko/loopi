import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// One journey, with the latest news of its vehicles.
@MainActor @Observable
final class JourneyModel {
    private(set) var known: Journeys
    /// Why the last answer couldn't be renewed.
    private(set) var refreshError: LoopiError?

    private static let pause: TimeInterval = 30
    /// Asks from a little before it starts, or it wouldn't be in the answer.
    private static let headStart: TimeInterval = 2 * 60

    private let id: Journey.ID
    private let client: LoopiClient

    init(page: JourneyPage, client: LoopiClient) {
        id = page.id
        known = page.answer
        self.client = client
    }

    func journey(at now: Date) -> Journey? { known.journey(id, at: now) }

    /// Asks for the same journey again and again until the task is cancelled.
    ///
    /// It asks from where the journey starts, not from where the rider is now:
    /// on the way they see the journey they chose, and not another one.
    func keepUpdating() async {
        while !Task.isCancelled {
            let wait = Self.pause - Date.now.timeIntervalSince(known.askedAt)
            if wait > 0, refreshError == nil {
                try? await Task.sleep(for: .seconds(wait))
            } else {
                await load()
                try? await Task.sleep(for: .seconds(Self.pause))
            }
        }
    }

    private func load() async {
        guard let journey = known.all.first(where: { $0.id == id }),
            let start = journey.legs.first?.path.points.first,
            let end = journey.legs.last?.path.points.last
        else { return }
        // Times only change on the way there. After that it is over.
        guard journey.end > .now, !journey.rides.isEmpty else { return }
        do {
            let answer = try await client.journeys(
                from: start, to: end,
                at: .leave(journey.withoutNews.start.addingTimeInterval(-Self.headStart)),
                names: .ofTheApp)
            try Task.checkCancellation()
            refreshError = nil
            // One that isn't in the answer any more keeps what we knew, and its
            // news gets old by itself.
            if answer.all.contains(where: { $0.id == id }) { known = answer }
        } catch let error as LoopiError {
            if !Task.isCancelled { refreshError = error }
        } catch {
            // The page has closed.
        }
    }
}
