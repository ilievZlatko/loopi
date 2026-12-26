import LoopiCore
import LoopiDesign
import SwiftUI

/// One vehicle on its way: when it leaves, which one it is, and how sure we are.
struct DepartureView: View {
    /// The nearer it is, the bigger.
    enum Place {
        case first, second, later

        init(index: Int) {
            self = index == 0 ? .first : index == 1 ? .second : .later
        }

        var diameter: CGFloat {
            switch self {
            case .first: 140
            case .second: 76
            case .later: 58
            }
        }
    }

    let departure: Departure
    let now: Date
    let timeZone: String
    let walkingMinutes: Int?
    let place: Place

    var body: some View {
        HStack(spacing: Space.m) {
            VehicleOrb(
                .init(departure.mode), isLive: departure.certainty != .scheduled,
                diameter: place.diameter)
            VStack(alignment: .leading, spacing: 0) {
                DepartureTime(departure: departure, now: now, timeZone: timeZone)
                    .textStyle(place == .first ? .minutesMedium : .minutesOrb)
                    .lineLimit(1)
                Text(verbatim: "\(departure.line)  \(departure.destination)")
                    .textStyle(place == .first ? .rowBold : .bodyBold)
                    .lineLimit(3)
                    .accessibilityLabel(
                        Text(.nowDepartureLabel(departure.line, departure.destination)))
                DepartureStatus(departure: departure, leaveNow: leaveNow)
                    .padding(.top, place == .first ? Space.s : 1)
            }
        }
        .accessibilityElement(children: .combine)
    }

    /// The rider gets there just in time if they go now.
    private var leaveNow: Bool {
        guard departure.certainty == .live, let walkingMinutes else { return false }
        return (0..<2).contains(departure.minutesLeft(at: now) - Double(walkingMinutes))
    }
}

extension VehicleOrb.Vehicle {
    init(_ mode: VehicleMode) {
        self =
            switch mode {
            case .metro: .metro
            case .tram: .tram
            case .trolleybus: .trolleybus
            case .bus, .other: .bus
            }
    }
}
