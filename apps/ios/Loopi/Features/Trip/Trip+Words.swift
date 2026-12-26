import LoopiCore
import LoopiDesign
import SwiftUI

extension TripPlace {
    /// The app's word for the rider's home or work, else its own name.
    var title: String {
        if case .saved(let kind) = kind, kind.isOnlyOne {
            String(localized: kind.name)
        } else {
            name
        }
    }

    var icon: Icon {
        switch kind {
        case .place: .mapPinFill
        case .stop: .busStop
        case .saved(let kind): kind.icon
        }
    }
}

extension Trip.End {
    var title: String {
        switch self {
        case .rider: String(localized: .planRider)
        case .place(let place): place.title
        }
    }
}

extension Trip.Time {
    /// Such as "Leave now" or "Be there by 9:00".
    func title(in city: City) -> String {
        switch self {
        case .now: String(localized: .planNow)
        case .leave(let time): String(localized: .planLeaveAt(time.tripTime(in: city)))
        case .arrive(let time): String(localized: .planArriveBy(time.tripTime(in: city)))
        }
    }
}

extension Date {
    /// The clock, and the weekday when it could be taken for today's: `9:05` or
    /// `Mon 9:05`. Late in the evening `0:15` is clear without it.
    func tripTime(in city: City, seenAt now: Date = .now) -> String {
        let clock = clockTime(in: city.timeZone)
        let isToday = ServiceDay(of: self, in: city.zone) == ServiceDay(of: now, in: city.zone)
        guard !isToday, abs(timeIntervalSince(now)) > 12 * 60 * 60 else { return clock }
        var style = Date.FormatStyle.dateTime.weekday(.abbreviated)
        style.timeZone = city.zone
        return "\(formatted(style)) \(clock)"
    }
}
