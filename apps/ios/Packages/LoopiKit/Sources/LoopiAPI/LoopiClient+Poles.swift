import LoopiCore

/// A pole on the street can have several ids. These ask for all of them and
/// answer as if there were one.
extension LoopiClient {
    /// What leaves a pole next.
    public func departures(from pole: [Stop.ID], in language: Language) async throws
        -> StopDepartures
    {
        let parts = try await ofEach(pole) { try await departures(from: $0, in: language) }
        guard let all = StopDepartures(merging: parts) else { throw LoopiError.unreadable }
        return all
    }

    /// Everything that leaves a pole on a day.
    public func timetable(of pole: [Stop.ID], on day: ServiceDay, in language: Language)
        async throws -> StopDay
    {
        let parts = try await ofEach(pole) { try await timetable(of: $0, on: day, in: language) }
        guard let all = StopDay(merging: parts) else { throw LoopiError.unreadable }
        return all
    }

    /// Asks for every id at once. One that a new timetable has dropped doesn't
    /// matter while another is still there.
    private func ofEach<Part: Sendable>(
        _ pole: [Stop.ID], ask: @escaping @Sendable (Stop.ID) async throws -> Part
    ) async throws -> [Part] {
        try await withThrowingTaskGroup(of: Result<Part, LoopiError>.self) { group in
            for id in pole {
                group.addTask {
                    do {
                        return .success(try await ask(id))
                    } catch let error as LoopiError where error.isNotInTimetable {
                        return .failure(error)
                    }
                }
            }
            var parts: [Part] = []
            var gone: LoopiError?
            for try await result in group {
                switch result {
                case .success(let part): parts.append(part)
                case .failure(let error): gone = error
                }
            }
            if parts.isEmpty, let gone { throw gone }
            return parts
        }
    }
}
