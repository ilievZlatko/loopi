import LoopiCore
import LoopiDesign
import SwiftUI

/// A vehicle on the map: its line, where it goes, and its next stop.
struct VehicleCard: View {
    let vehicle: Vehicle
    /// Whether we still know where it is.
    let isLive: Bool
    let now: Date
    let close: () -> Void

    var body: some View {
        MapCard(close: close) {
            HStack(spacing: Space.m) {
                LineNumber(vehicle.line)
                Text(.mapVehicleTo(vehicle.destination))
                    .textStyle(.rowBold)
                    .lineLimit(3)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(.nowDepartureLabel(vehicle.line, vehicle.destination)))
            .accessibilityAddTraits(.isHeader)
        } content: {
            VStack(alignment: .leading, spacing: Space.s) {
                if isLive {
                    LiveStatus(minutesLate: vehicle.minutesLate)
                    if let next = vehicle.next { nextStop(next) }
                } else {
                    StatusLabel(.noLiveData, Text(.statusNone))
                }
            }
        }
    }

    private func nextStop(_ next: Vehicle.Call) -> some View {
        HStack(alignment: .lastTextBaseline, spacing: Space.m) {
            VStack(alignment: .leading, spacing: 0) {
                Text(.mapVehicleNext)
                    .textStyle(.captionSemiBold)
                    .foregroundStyle(.textSub)
                Text(next.stop.name)
                    .textStyle(.bodyBold)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if let minutesLeft = next.minutesLeft(at: now) {
                MinutesText(minutesLeft: minutesLeft)
                    .textStyle(.minutesRow)
            }
        }
        .accessibilityElement(children: .combine)
    }
}
