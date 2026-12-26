import LoopiCore
import LoopiDesign
import SwiftUI

/// The shape of what is coming, while it loads.
struct NowLoading: View {
    var body: some View {
        VStack(spacing: Space.xl) {
            RoadLayout(minutes: 12) {
                RoadParts(scale: .init(for: []))
                shape(orb: 140, time: 110, line: 140, height: 34)
                    .roadPart(.departure(minutes: 3))
                shape(orb: 76, time: 72, line: 90).roadPart(.departure(minutes: 6))
                shape(orb: 58, time: 72, line: 90).roadPart(.departure(minutes: 8.3))
                shape(orb: 58, time: 72, line: 90).roadPart(.departure(minutes: 11))
            }
            .accessibilityHidden(true)
            Text(.nowLooking)
                .textStyle(.bodyBold)
        }
        .padding(.leading, Space.s)
        .padding(.trailing, Space.l)
        .padding(.top, Space.xl)
        .padding(.bottom, Space.l)
    }

    private func shape(
        orb: CGFloat, time: CGFloat, line: CGFloat, height: CGFloat = 20
    ) -> some View {
        HStack(spacing: Space.m) {
            Circle().frame(width: orb, height: orb)
            VStack(alignment: .leading, spacing: Space.m) {
                Capsule().frame(width: time, height: height)
                Capsule().frame(width: line, height: 14)
            }
        }
        .foregroundStyle(.surfaceLine)
    }
}
