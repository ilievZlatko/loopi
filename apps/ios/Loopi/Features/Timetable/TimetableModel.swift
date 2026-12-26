import Foundation
import LoopiAPI
import LoopiCore
import LoopiStore
import Observation

/// A day's timetable of one stop, under all the ids its pole has.
@MainActor @Observable
final class TimetableModel {
    enum Phase: Equatable {
        case loading
        case loaded(StopDay)
        case failed(LoopiError)
    }

    private(set) var phase = Phase.loading
    /// When we got the timetable.
    private(set) var askedAt = Date.distantPast
    /// Why a kept copy couldn't be renewed.
    private(set) var refreshError: LoopiError?

    private static let pause = Duration.seconds(15)

    private let client: LoopiClient
    private let copies: OfflineCopies

    init(client: LoopiClient, copies: OfflineCopies) {
        self.client = client
        self.copies = copies
    }

    /// Asks once, and again and again when that fails.
    func load(_ pole: [Stop.ID], on day: ServiceDay) async {
        phase = .loading
        refreshError = nil
        let key = CopyKey.stop(pole, on: day, in: .ofTheApp)
        if let copy = await copies.kept(key), !Task.isCancelled {
            phase = .loaded(copy.value)
            askedAt = copy.at
        }
        while !Task.isCancelled {
            do {
                let timetable = try await client.timetable(of: pole, on: day, in: .ofTheApp)
                try Task.checkCancellation()
                refreshError = nil
                phase = .loaded(timetable)
                return await copies.keep(timetable, as: key)
            } catch let error as LoopiError {
                guard !Task.isCancelled else { return }
                if case .loaded = phase { refreshError = error } else { phase = .failed(error) }
            } catch {
                return
            }
            try? await Task.sleep(for: Self.pause)
        }
    }
}
