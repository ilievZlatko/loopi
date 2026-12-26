import LoopiCore
import LoopiDesign
import SwiftUI

/// The road itself, with its minutes. Only a picture: every departure says its
/// own time.
struct RoadParts: View {
    let scale: RoadScale

    var body: some View {
        Group {
            Capsule()
                .fill(.surfaceGlass)
                .strokeBorder(.surfaceEdge, lineWidth: 1.25)
                .roadPart(.road)
            ForEach(scale.ticks, id: \.self) { tick in
                dot(6).roadPart(.dot(minutes: Double(tick)))
                Text(.timeMinutes(tick))
                    .textStyle(.noteSemiBold)
                    .foregroundStyle(.textSub)
                    .roadPart(.label(minutes: Double(tick)))
            }
            dot(12).roadPart(.dot(minutes: 0))
            Text(.timeNow)
                .textStyle(.captionBold)
                .roadPart(.label(minutes: 0))
        }
        .accessibilityHidden(true)
    }

    private func dot(_ size: CGFloat) -> some View {
        Circle()
            .fill(.textInk)
            .frame(width: size, height: size)
    }
}
