import AppIntents
import LoopiCore
import LoopiDesign
import SwiftUI
import WidgetKit

/// The trip on the Lock Screen, and on the Watch.
struct TripBanner: View {
    let look: TripLook

    @Environment(\.activityFamily) private var family
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        if family == .small {
            small
        } else {
            large
                .padding(Space.l)
                .foregroundStyle(.textInk)
                // iOS cuts off what is higher than 160 points.
                .dynamicTypeSize(...DynamicTypeSize.xLarge)
                .activityBackgroundTint(AuraColor.surfaceSheet.color(in: scheme))
                .widgetURL(TripLink.url)
        }
    }

    @ViewBuilder private var large: some View {
        switch look.trip.kind {
        case .getOffNext, .arrived:
            HStack(spacing: Space.m) {
                HappyBus(diameter: 56)
                BigStep(trip: look.trip)
                if look.trip.kind == .getOffNext {
                    Button(intent: GotItIntent()) {
                        Text(.tripGotIt)
                            .textStyle(.smallBold)
                            .foregroundStyle(.actionGot)
                            .padding(.horizontal, Space.l)
                            .frame(minHeight: Size.tap)
                            .background(.actionGo, in: .capsule)
                    }
                    .buttonStyle(.plain)
                }
            }
        default:
            VStack(alignment: .leading, spacing: Space.s) {
                HStack(spacing: Space.s) {
                    if let line = look.trip.line { LineNumber(line) }
                    Text(look.trip.title)
                        .textStyle(.rowBold)
                        // The ride bar takes the room of the second line.
                        .lineLimit(look.trip.kind == .ride ? 1 : 2)
                        .minimumScaleFactor(0.8)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    TripMinutes(look: look)
                        .textStyle(.titlePlace)
                        .lineLimit(1)
                }
                TripDetails(look: look)
            }
        }
    }

    /// Black on the Watch, and only two lines high.
    private var small: some View {
        HStack(spacing: Space.s) {
            switch look.trip.kind {
            case .getOffNext, .arrived:
                HappyBus(diameter: 36)
                BigStep(trip: look.trip)
            default:
                VStack(alignment: .leading, spacing: 0) {
                    HStack(spacing: Space.xs) {
                        if let line = look.trip.line {
                            Text(verbatim: line).textStyle(.rowBold)
                        }
                        Text(look.trip.title).textStyle(.smallSemiBold)
                    }
                    if let next = look.next { Text(next).textStyle(.captionSemiBold) }
                }
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)
                TripMinutes(look: look)
                    .textStyle(.minutesRow)
                    .lineLimit(1)
            }
        }
        .padding(Space.s)
        .environment(\.colorScheme, .dark)
        .foregroundStyle(.textInk)
        .dynamicTypeSize(...DynamicTypeSize.large)
    }
}
