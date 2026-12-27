import Foundation
import LoopiCore

/// What an alert of a trip says.
struct TripWords {
    let title: LocalizedStringResource
    let text: LocalizedStringResource

    init(_ alert: TripAlert, on journey: Journey, to destination: String, in city: City) {
        let ride = alert.leg.flatMap {
            journey.legs.indices.contains($0) ? journey.legs[$0].ride : nil
        }
        switch alert.kind {
        case .leave:
            title = .tripLeaveNow
            text = .routeWalkTo(journey.rides.first?.from.name ?? destination)
        case .busDue:
            title = .tripComing(ride?.line ?? "")
            text = .tripStopTime(
                alert.stop?.name ?? "",
                (ride?.start ?? alert.due).clockTime(in: city.timeZone))
        case .getOffNext:
            title = .tripNextOff
            text = .mapStopLabel(alert.stop?.name ?? "")
        case .arrived:
            title = .tripThere
            text = .tripStopTime(destination, journey.end.clockTime(in: city.timeZone))
        }
    }
}
