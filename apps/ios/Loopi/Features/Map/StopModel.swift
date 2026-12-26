import Foundation
import LoopiAPI
import LoopiCore
import LoopiStore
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

    /// Longer than this nobody should look at an empty card.
    private static let patience = Duration.seconds(1.5)

    private let client: LoopiClient
    private let copies: OfflineCopies

    init(client: LoopiClient, copies: OfflineCopies) {
        self.client = client
        self.copies = copies
    }

    func startOver() {
        phase = .loading
    }

    /// Asks again and again until the task is cancelled.
    func keepUpdating(_ pole: [Stop.ID], in city: City) async {
        async let _ = showTimetable(of: pole, in: city, after: Self.patience)
        while !Task.isCancelled {
            do {
                let answer = try await client.departures(from: pole, in: .ofTheApp)
                try Task.checkCancellation()
                phase = .loaded(answer)
                refreshError = nil
            } catch let error as LoopiError {
                await showTimetable(of: pole, in: city)
                guard !Task.isCancelled else { return }
                if case .loaded = phase { refreshError = error } else { phase = .failed(error) }
            } catch {
                return
            }
            try? await Task.sleep(for: .seconds(15))
        }
    }

    /// Shows the kept timetable while there is no answer. A time that was live
    /// when we got it becomes the timetable's as soon as it is too old.
    private func showTimetable(of pole: [Stop.ID], in city: City, after wait: Duration = .zero)
        async
    {
        do { try await Task.sleep(for: wait) } catch { return }
        let today = ServiceDay(of: .now, in: city.zone)
        var days: [OfflineCopies.Copy<StopDay>] = []
        for day in [today, today.adding(days: 1)] {
            if let copy = await copies.kept(.stop(pole, on: day, in: .ofTheApp)) {
                days.append(copy)
            }
        }
        guard case .loading = phase, !Task.isCancelled, let oldest = days.map(\.at).min(),
            let kept = StopDepartures(timetable: days.map(\.value), keptAt: oldest)
        else { return }
        phase = .loaded(kept)
    }
}
