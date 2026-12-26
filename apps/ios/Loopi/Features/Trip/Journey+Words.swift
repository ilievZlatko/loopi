import Foundation
import LoopiCore
import LoopiDesign

extension Journey {
    /// How it goes, such as "Walk 2 min, ride 15 min, walk 3 min".
    var summary: String {
        let words = parts.compactMap { part -> String? in
            let minutes = Int((part.seconds / 60).rounded())
            guard minutes > 0 else { return nil }
            return switch part.kind {
            case .walk: String(localized: .routeWalk(minutes))
            case .wait: String(localized: .routeWait(minutes))
            case .ride: String(localized: .routeRide(minutes))
            }
        }
        .joined(separator: ", ")
        return words.prefix(1).localizedUppercase + words.dropFirst()
    }

    /// Its lines, such as "17, 31". Empty for a way on foot.
    var lineNames: String {
        rides.map(\.line).joined(separator: ", ")
    }
}

extension JourneyRide {
    /// How sure its time is, in one or two words.
    var status: (kind: StatusLabel.Status, words: String) {
        switch certainty {
        case .scheduled: (.timetable, String(localized: .statusTimetable))
        case .estimated: (.estimated, String(localized: .statusEstimated))
        case .live:
            minutesLate >= LiveStatus.late
                ? (.late, String(localized: .statusLate(minutesLate)))
                : (.live, String(localized: .statusLive))
        }
    }

    /// Such as "leaves in 3 min", or "leaves at 8:52" when that is long or only
    /// the timetable says so.
    func leaving(at now: Date, in city: City) -> String {
        let minutes = Int((start.timeIntervalSince(now) / 60).rounded(.down))
        return if certainty == .scheduled || minutes >= 60 {
            String(localized: .routeLeavesAt(start.tripTime(in: city, seenAt: now)))
        } else if minutes > 0 {
            String(localized: .routeLeavesIn(minutes))
        } else {
            String(localized: .routeLeavesNow)
        }
    }
}
