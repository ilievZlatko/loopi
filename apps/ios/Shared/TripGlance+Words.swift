import Foundation
import LoopiCore
import LoopiDesign

/// What a running trip says, the same in the app, in the Dynamic Island and on the
/// Lock Screen.
extension TripGlance {
    var isLive: Bool { certainty == .live }

    /// What the rider does now, in a few words.
    var title: LocalizedStringResource {
        switch kind {
        case .leave: .tripLeaveAt(clock(until))
        case .walk: .routeWalkTo(place ?? destination)
        case .wait: .tripWait(line ?? "")
        case .ride: .mapVehicleTo(place ?? destination)
        case .getOffNext: .tripNextOff
        case .arrived: .tripThere
        }
    }

    /// Under the bar: what comes next.
    var next: LocalizedStringResource? {
        switch kind {
        case .ride: nextStop.map { .tripNextStop($0) }
        case .leave, .walk:
            if let place, kind == .leave {
                .routeWalkTo(place)
            } else if let line, let leaves {
                hasLeft
                    ? .tripLeft(line, clock(leaves)) : .tripLeaves(line, clock(leaves))
            } else {
                nil
            }
        case .wait: place.map { .mapStopLabel($0) }
        case .getOffNext: place.map { .mapStopLabel($0) }
        case .arrived: nil
        }
    }

    /// The time that matters, such as "Get off 9:02". Not sure of it, "about 9:02".
    var time: LocalizedStringResource {
        switch kind {
        case .ride, .getOffNext:
            isLive ? .tripGetOffTime(clock(until)) : .tripGetOffAbout(clock(until))
        default: .routeBeThere(clock(end))
        }
    }

    var status: (kind: StatusLabel.Status, words: LocalizedStringResource) {
        switch certainty {
        case .scheduled: (.timetable, .statusTimetable)
        case .estimated: (.estimated, .statusEstimated)
        case .live:
            minutesLate >= LiveStatus.late
                ? (.late, .statusLate(minutesLate)) : (.live, .statusLive)
        }
    }

    func clock(_ time: Date) -> String { time.clockTime(in: timeZone) }

    /// Whether there is a vehicle to say something about.
    var hasRide: Bool { line != nil }
}
