import LoopiCore
import LoopiDesign
import SwiftUI

/// The other stops around, to look at one of them instead.
struct StopChoice: View {
    let stops: [NearbyStop]
    let isNearRider: Bool
    let chosen: Stop.ID?
    let choose: (Stop.ID) -> Void

    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.l) {
                ScreenTitle(Text(isNearRider ? .nowStopsTitle : .nowStopsTitleCenter))
                ChoiceCard(stops, chosen: chosen) { nearby in
                    choose(nearby.id)
                    dismiss()
                } row: { nearby in
                    StopRow(nearby: nearby, isNearRider: isNearRider)
                }
            }
            .padding(.horizontal, Space.l)
            .padding(.vertical, Space.xl)
        }
        .foregroundStyle(.textInk)
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .presentationBackground { AuraBackground() }
    }
}
