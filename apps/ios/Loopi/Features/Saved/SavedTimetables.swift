import Foundation
import LoopiAPI
import LoopiCore
import LoopiStore

/// Fetches today's and tomorrow's timetable of what the rider saved, so that it
/// opens without a connection.
struct SavedTimetables {
    let client: LoopiClient
    let copies: OfflineCopies

    /// A timetable changes once a day at most.
    private static let freshFor: TimeInterval = 12 * 3600

    /// One after the other: nobody is waiting for them. Stops at the first
    /// failure and tries again when the rider comes back to the app.
    func renew(lines: [Line.ID], poles: [[Stop.ID]], in city: City) async {
        await copies.removeOldDays()
        let today = ServiceDay(of: .now, in: city.zone)
        do {
            for day in [today, today.adding(days: 1)] {
                for pole in poles {
                    try await renew(.stop(pole, on: day, in: .ofTheApp)) {
                        try await client.timetable(of: pole, on: day, in: .ofTheApp)
                    }
                }
                for line in lines {
                    try await renew(.line(line, on: day, in: .ofTheApp)) {
                        try await client.line(line, on: day, in: .ofTheApp)
                    }
                }
            }
        } catch {
            // The copies we have stay.
        }
    }

    private func renew<Value>(_ key: CopyKey<Value>, ask: () async throws -> Value) async throws {
        if await copies.has(key, notOlderThan: Self.freshFor) { return }
        do {
            let answer = try await ask()
            try Task.checkCancellation()
            await copies.keep(answer, as: key)
        } catch let error as LoopiError where error.isNotInTimetable {
            // Gone from the city's timetable. The others are still there.
        }
    }
}
