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

    private var style: Date.FormatStyle {
        var style = Date.FormatStyle.dateTime
        style.timeZone = timeZone
        return style
    }
}
