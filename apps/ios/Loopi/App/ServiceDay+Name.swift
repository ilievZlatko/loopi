import Foundation
import LoopiCore

extension ServiceDay {
    /// Such as "Fri 25".
    var shortName: String {
        noon.formatted(style.weekday(.abbreviated).day())
    }

    /// Such as "Friday, 25 December".
    var fullName: String {
        noon.formatted(style.weekday(.wide).day().month(.wide))
    }

    /// Such as "25 December".
    var dateName: String {
        noon.formatted(style.day().month(.wide))
    }

    /// The same, with its year when that isn't the year of `today`.
    func dateName(seenOn today: Date) -> String {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = timeZone
        guard !calendar.isDate(noon, equalTo: today, toGranularity: .year) else {
            return dateName
        }
        return noon.formatted(style.day().month(.wide).year())
    }

    private var style: Date.FormatStyle {
        var style = Date.FormatStyle.dateTime
        style.timeZone = timeZone
        return style
    }
}
