import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// What leaves one stop next, under all the ids its pole has.
@MainActor @Observable
final class StopModel {
    enum Phase: Equatable {
        case loading
        case loaded(StopDepartures)
        case failed(LoopiError)
    }

    private(set) var phase = Phase.loading
    /// Why the last answer couldn't be renewed. What we have stays on screen.
    private(set) var refreshError: LoopiError?

    private let client: LoopiClient

    init(client: LoopiClient) {
        self.client = client
    }

    func startOver() {
        phase = .loading
    }

    /// Asks again and again until the task is cancelled.
    func keepUpdating(_ pole: [Stop.ID]) async {
        while !Task.isCancelled {
            do {
                let answer = try await departures(from: pole)
                try Task.checkCancellation()
                phase = .loaded(answer)
                refreshError = nil
            } catch let error as LoopiError {
                if case .loaded = phase { refreshError = error } else { phase = .failed(error) }
            } catch {
                return
            }
            try? await Task.sleep(for: .seconds(15))
        }
    }

    private func departures(from pole: [Stop.ID]) async throws -> StopDepartures {
        let parts = try await withThrowingTaskGroup(of: StopDepartures.self) { [client] group in
            for id in pole {
                group.addTask { try await client.departures(from: id, in: .ofTheApp) }
            }
            var parts: [StopDepartures] = []
            for try await part in group { parts.append(part) }
            return parts
        }
        guard let all = StopDepartures(merging: parts) else { throw LoopiError.unreadable }
        return all
    }
}
