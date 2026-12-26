import Foundation

/// A day of a city's timetable, in its own time zone.
public struct ServiceDay: Hashable, Comparable, Sendable {
    /// Noon, so that no change of the clocks moves it to another day.
    public let noon: Date
    public let timeZone: TimeZone

    public init(of moment: Date, in timeZone: TimeZone) {
        self.timeZone = timeZone
        let calendar = Self.calendar(in: timeZone)
        noon =
            calendar.date(bySettingHour: 12, minute: 0, second: 0, of: moment) ?? moment
    }

    public func adding(days: Int) -> ServiceDay {
        let calendar = Self.calendar(in: timeZone)
        return ServiceDay(
            of: calendar.date(byAdding: .day, value: days, to: noon) ?? noon, in: timeZone)
    }

    /// As the API writes it: `2026-12-24`.
    public var text: String {
        let parts = Self.calendar(in: timeZone).dateComponents([.year, .month, .day], from: noon)
        func digits(_ number: Int?, _ count: Int) -> String {
            let text = String(number ?? 0)
            return String(repeating: "0", count: max(0, count - text.count)) + text
        }
        return "\(digits(parts.year, 4))-\(digits(parts.month, 2))-\(digits(parts.day, 2))"
    }

    public static func < (a: ServiceDay, b: ServiceDay) -> Bool { a.noon < b.noon }

    private static func calendar(in timeZone: TimeZone) -> Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = timeZone
        return calendar
    }
}
