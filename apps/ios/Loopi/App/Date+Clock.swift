import Foundation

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
}
