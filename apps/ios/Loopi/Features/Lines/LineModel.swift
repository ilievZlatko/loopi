import Foundation
import LoopiAPI
import LoopiCore
import LoopiStore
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
    private let copies: OfflineCopies
    private var shown: Question?
    /// The day we have written down. Once is enough: its next times change all
    /// the time, but nobody needs them later.
    private var keptDay: ServiceDay?

    init(client: LoopiClient, copies: OfflineCopies) {
        self.client = client
        self.copies = copies
    }

    func startOver() {
        phase = .loading
    }

    /// Asks again and again for today, and once for another day, until the task
    /// is cancelled.
    func keepUpdating(_ question: Question, in city: City) async {
        if shown?.day != question.day {
            phase = .loading
            refreshError = nil
        }
        if shown?.direction != question.direction || question.day != nil { vehicles = nil }
        shown = question
        if case .loading = phase, let copy = await copies.kept(key(of: question, in: city)),
            !Task.isCancelled
        {
            phase = .loaded(copy.value)
        }
        while !Task.isCancelled {
            do {
                try await load(question)
                refreshError = nil
                await keep(question, in: city)
                if question.day != nil { return }
            } catch let error as LoopiError {
                guard !Task.isCancelled else { return }
                if case .loaded = phase { refreshError = error } else { phase = .failed(error) }
            } catch {
                return
            }
            try? await Task.sleep(for: Self.pause)
        }
    }

    private func keep(_ question: Question, in city: City) async {
        let day = question.day ?? ServiceDay(of: .now, in: city.zone)
        guard day != keptDay, case .loaded(let line) = phase else { return }
        keptDay = day
        await copies.keep(line, as: key(of: question, in: city))
    }

    private func key(of question: Question, in city: City) -> CopyKey<LineDay> {
        .line(
            question.line, on: question.day ?? ServiceDay(of: .now, in: city.zone), in: .ofTheApp)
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
