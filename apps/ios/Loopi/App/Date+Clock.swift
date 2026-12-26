import Foundation

extension Locale {
    /// Whether the clock needs AM and PM.
    var hasTwelveHours: Bool { [.oneToTwelve, .zeroToEleven].contains(hourCycle) }
}

extension Date {
    /// Such as `8:52`, in the city's time zone and the way the phone writes times.
    /// - Parameter isShort: Without AM or PM, where the hour is clear anyway.
    func clockTime(in timeZone: String, isShort: Bool = false) -> String {
        var style = Date.FormatStyle.dateTime
            .hour(.defaultDigits(amPM: isShort ? .omitted : .abbreviated))
            .minute()
        style.timeZone = TimeZone(identifier: timeZone) ?? .current
        return formatted(style)
    }

    /// The hour alone, for a row of a timetable: `8`, or `8 AM` on a phone with
    /// a 12-hour clock.
    func hourName(in timeZone: String) -> String {
        if Locale.current.hasTwelveHours {
            var style = Date.FormatStyle.dateTime.hour()
            style.timeZone = TimeZone(identifier: timeZone) ?? .current
            return formatted(style)
        }
        return part(.hour, in: timeZone).formatted(.number.grouping(.never))
    }

    /// The minutes alone, such as `05`.
    func minuteName(in timeZone: String) -> String {
        part(.minute, in: timeZone).formatted(.number.precision(.integerLength(2)))
    }

    private func part(_ part: Calendar.Component, in timeZone: String) -> Int {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: timeZone) ?? .current
        return calendar.component(part, from: self)
    }
}
