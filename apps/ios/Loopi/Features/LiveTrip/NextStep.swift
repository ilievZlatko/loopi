import LoopiCore
import LoopiDesign
import SwiftUI

/// What comes after the ride: a walk, or the next line.
struct NextStep: View {
    let leg: JourneyLeg
    /// Where the trip goes.
    let to: String
    let city: City

    var body: some View {
        HStack(spacing: Space.m) {
            IconView(icon, size: 22)
            Text(words)
                .textStyle(.bodySemiBold)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.m)
        .glassCard()
        .accessibilityElement(children: .combine)
    }

    private var icon: Icon {
        leg.ride == nil ? .personSimpleWalkFill : .pathFill
    }

    private var words: LocalizedStringResource {
        switch leg {
        case .walk(let walk): .tripThenWalk(max(1, Int((walk.seconds / 60).rounded())), to)
        case .ride(let ride): .tripThenChange(ride.line)
        }
    }
}
