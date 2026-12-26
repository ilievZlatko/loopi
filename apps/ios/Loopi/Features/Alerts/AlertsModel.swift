import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// The alerts of the city the rider looks at. One for the whole app: the pages
/// of its lines show them too.
@MainActor @Observable
final class AlertsModel {
    enum Phase: Equatable {
        case loading
        case loaded(CityAlerts)
        case failed(LoopiError)
    }

    private(set) var phase = Phase.loading
    /// Why the last answer couldn't be renewed. What we have stays on screen.
    private(set) var refreshError: LoopiError?

    /// Our server reads them as often.
    private static let pause: TimeInterval = 5 * 60
    /// After a failure, or while the city's notices can't be read.
    private static let shortPause: TimeInterval = 60

    private let client: LoopiClient
    private var cityID: City.ID?

    init(client: LoopiClient) {
        self.client = client
    }

    func startOver() {
        phase = .loading
    }

    /// What we know about a line now.
    func alerts(about line: Line.ID, in city: City) -> [ServiceAlert] {
        guard cityID == city.id, case .loaded(let answer) = phase else { return [] }
        return answer.about(line)
    }

    /// Asks again and again until the task is cancelled, but not for what we
    /// have just heard on another page.
    func keepUpdating(_ city: City) async {
        if cityID != city.id {
            cityID = city.id
            refreshError = nil
            phase = .loading
        }
        while !Task.isCancelled {
            let wait = untilNext(at: .now)
            if wait > 0 {
                try? await Task.sleep(for: .seconds(wait))
            } else {
                await load(city)
                if hasFailed { try? await Task.sleep(for: .seconds(Self.shortPause)) }
            }
        }
    }

    private var hasFailed: Bool {
        if case .failed = phase { true } else { refreshError != nil }
    }

    private func untilNext(at now: Date) -> TimeInterval {
        guard refreshError == nil, case .loaded(let answer) = phase else { return 0 }
        let pause = answer.isAvailable ? Self.pause : Self.shortPause
        return pause - now.timeIntervalSince(answer.askedAt)
    }

    private func load(_ city: City) async {
        do {
            let answer = try await client.alerts(in: city.id, language: .ofTheApp)
            try Task.checkCancellation()
            refreshError = nil
            phase = .loaded(answer)
        } catch let error as LoopiError {
            // An answer that comes too late belongs to another city.
            guard !Task.isCancelled else { return }
            if case .loaded = phase { refreshError = error } else { phase = .failed(error) }
        } catch {
            // The screen went away. It asks again when it comes back.
        }
    }
}
