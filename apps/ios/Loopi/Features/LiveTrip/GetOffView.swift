import LoopiCore
import LoopiDesign
import SwiftUI

/// "Get off next", as big as it can be: one stop before the rider's.
struct GetOffView: View {
    let alert: TripAlert
    let moment: TripMoment
    let destination: String

    @Environment(TripModel.self) private var trips

    var body: some View {
        ScrollView {
            VStack(spacing: Space.xxl) {
                VStack(spacing: Space.m) {
                    BigWords(text: String(localized: .tripNextOff))
                        .accessibilityAddTraits(.isHeader)
                    Text(verbatim: alert.stop?.name ?? "")
                        .textStyle(.titlePlace)
                }
                BusOrb(diameter: 240, isHappy: true)
                if let then {
                    Text(then).textStyle(.rowBold)
                }
            }
            .multilineTextAlignment(.center)
            .padding(Space.xl)
            .frame(maxWidth: .infinity)
        }
        .defaultScrollAnchor(.center, for: .alignment)
        .scrollBounceBehavior(.basedOnSize)
        .safeAreaInset(edge: .bottom, spacing: 0) {
            Button(.tripGotIt, action: trips.gotIt)
                .buttonStyle(.main)
                .controlSize(.large)
                .frame(maxWidth: 480)
                .padding(.horizontal, Space.l)
                .padding(.vertical, Space.s)
        }
        .background { AuraBackground(.getOff) }
    }

    /// What comes after getting off.
    private var then: LocalizedStringResource? {
        let legs = moment.journey.legs
        guard let leg = alert.leg, leg + 1 < legs.count else { return nil }
        // A walk between two lines matters less than the next line.
        if let ride = legs[(leg + 1)...].lazy.compactMap(\.ride).first {
            return .tripThenChange(ride.line)
        }
        let minutes = Int((legs[leg + 1].end.timeIntervalSince(legs[leg + 1].start) / 60).rounded())
        return minutes > 0 ? .tripThenWalk(minutes, destination) : nil
    }
}
