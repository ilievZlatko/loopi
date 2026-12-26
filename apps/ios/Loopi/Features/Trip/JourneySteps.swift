import LoopiCore
import LoopiDesign
import SwiftUI

/// The steps of a journey, beside one long bar from its start to its end.
struct JourneySteps: View {
    let journey: Journey
    let trip: Trip
    let city: City

    @ScaledMetric(relativeTo: .body) private var clock: CGFloat = 50

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(journey.legs.indices, id: \.self) { index in
                switch journey.legs[index] {
                case .walk(let walk):
                    WalkStep(
                        walk: walk, to: nextStop(after: index),
                        wait: wait(after: index), startsHere: index == 0, city: city, clock: width)
                case .ride(let ride):
                    RideStep(
                        ride: ride, isAlone: index == 0 || journey.legs[index - 1].ride != nil,
                        city: city, clock: width)
                    if index + 1 < journey.legs.count, journey.legs[index + 1].ride != nil {
                        WaitStep(minutes: wait(after: index), clock: width)
                    }
                }
            }
            FinishStep(name: trip.to.title, time: journey.end, city: city, clock: width)
        }
        .background(alignment: .topLeading) {
            RoundedRectangle(cornerRadius: JourneyRail.width / 2)
                .fill(.mapLand)
                .strokeBorder(.surfaceEdge, lineWidth: 1.25)
                .frame(width: JourneyRail.width)
                .padding(.leading, width + Space.m)
        }
    }

    /// Wide enough for a time, with AM or PM where the phone has it.
    private var width: CGFloat { clock * (Locale.current.hasTwelveHours ? 1.5 : 1) }

    private func nextStop(after index: Int) -> String {
        journey.legs[(index + 1)...].lazy.compactMap(\.ride).first?.from.name ?? trip.to.title
    }

    /// The minutes until the next ride, once the rider is at its stop.
    private func wait(after index: Int) -> Int {
        guard index > 0, let ride = journey.legs[(index + 1)...].lazy.compactMap(\.ride).first
        else { return 0 }
        return max(0, Int((ride.start.timeIntervalSince(journey.legs[index].end) / 60).rounded()))
    }
}
