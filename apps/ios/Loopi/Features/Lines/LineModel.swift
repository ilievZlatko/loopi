import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// A line on the day the rider looks at, and where its vehicles are now.
@MainActor @Observable
final class LineModel {
    enum Phase: Equatable {
        case loading
        case loaded(LineDay)
        case failed(LoopiError)
    }

    /// What the rider looks at.
    struct Question: Hashable {
        let line: Line.ID
        /// `nil` is today.
        let day: ServiceDay?
        /// `nil` until we know which ways it has.
        let direction: LineDirection.ID?
    }

    private(set) var phase = Phase.loading {
        didSet { if case .loaded(let line) = phase { latest = line } }
    }
    /// The last answer, maybe of another day: the title stays while a day loads.
    private(set) var latest: LineDay?
    private(set) var vehicles: LineVehicles?
    /// Why the last answer couldn't be renewed. What we have stays on screen.
    private(set) var refreshError: LoopiError?

    private static let pause = Duration.seconds(15)

    private let client: LoopiClient
    private var shown: Question?

    init(client: LoopiClient) {
        self.client = client
    }

    func startOver() {
        phase = .loading
    }

    /// Asks again and again for today, and once for another day, until the task
    /// is cancelled.
    func keepUpdating(_ question: Question) async {
        if shown?.day != question.day { phase = .loading }
        if shown?.direction != question.direction || question.day != nil { vehicles = nil }
        shown = question
        while !Task.isCancelled {
            do {
                try await load(question)
                refreshError = nil
                if question.day != nil { return }
            } catch let error as LoopiError {
                if case .loaded = phase { refreshError = error } else { phase = .failed(error) }
            } catch {
                return
            }
            try? await Task.sleep(for: Self.pause)
        }
    }

    private func load(_ question: Question) async throws {
        async let line = client.line(question.line, on: question.day, in: .ofTheApp)
        if question.day == nil, let direction = question.direction {
            async let latest = client.vehicles(
                of: question.line, direction: direction, in: .ofTheApp)
            let answer = try await (line, latest)
            try Task.checkCancellation()
            phase = .loaded(answer.0)
            vehicles = answer.1
        } else {
            let answer = try await line
            try Task.checkCancellation()
            phase = .loaded(answer)
        }
    }
}
