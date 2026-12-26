import LoopiAPI
import LoopiCore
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

    private let client: LoopiClient

    init(client: LoopiClient) {
        self.client = client
    }

    func load(_ pole: [Stop.ID], on day: ServiceDay) async {
        phase = .loading
        do {
            let parts = try await withThrowingTaskGroup(of: StopDay.self) { [client] group in
                for id in pole {
                    group.addTask { try await client.timetable(of: id, on: day, in: .ofTheApp) }
                }
                var parts: [StopDay] = []
                for try await part in group { parts.append(part) }
                return parts
            }
            try Task.checkCancellation()
            phase = StopDay(merging: parts).map(Phase.loaded) ?? .failed(.unreadable)
        } catch let error as LoopiError {
            phase = .failed(error)
        } catch {
            return
        }
    }
}
