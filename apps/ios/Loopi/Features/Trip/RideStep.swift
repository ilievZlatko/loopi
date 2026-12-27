import LoopiCore
import LoopiDesign
import SwiftUI

/// A ride: which line, how sure its time is, the stops on the way, and where to
/// get off.
struct RideStep: View {
    let ride: JourneyRide
    /// Whether no walk before it has named the stop.
    let isAlone: Bool
    let city: City
    let clock: CGFloat

    @State private var isOpen = false
    /// The middle of each stop's name, from the top.
    @State private var middles: [Int: CGFloat] = [:]
    @Environment(Navigator.self) private var navigator
    @Environment(\.dynamicTypeSize) private var textSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        StepRow(
            clock: clock, start: ride.start.clockTime(in: city.timeZone),
            end: ride.end.clockTime(in: city.timeZone)
        ) {
            JourneyRail(
                ride.mode, isLive: ride.certainty != .scheduled, count: ride.between.count,
                stops: isOpen ? ride.between.indices.compactMap { middles[$0] } : [])
        } words: {
            VStack(alignment: .leading, spacing: Space.s) {
                line
                if !ride.between.isEmpty { stops }
                VStack(alignment: .leading, spacing: Space.xs) {
                    Text(.routeGetOff(ride.to.name)).textStyle(.rowBold)
                    HStack(spacing: Space.xs) {
                        IconView(.bellFill, size: 16, growsLike: .footnote)
                        Text(.routeBell).textStyle(.captionSemiBold)
                    }
                    .foregroundStyle(.textSub)
                }
                .padding(.top, Space.l)
                .accessibilityElement(children: .combine)
            }
        }
        .coordinateSpace(.named(Self.space))
    }

    nonisolated private static let space = "ride-step"

    /// Leads to the line's own page.
    private var line: some View {
        VStack(alignment: .leading, spacing: Space.xs) {
            Button {
                navigator[navigator.tab].append(
                    LinePage(lineID: ride.lineID, direction: nil, city: city))
            } label: {
                let layout =
                    textSize.isAccessibilitySize
                    ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.xs))
                    : AnyLayout(HStackLayout(spacing: Space.s))
                layout {
                    LineNumber(ride.line)
                    Text(.mapVehicleTo(ride.destination))
                        .textStyle(.rowBold)
                        .multilineTextAlignment(.leading)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(Text(.nowDepartureLabel(ride.line, ride.destination)))
            VStack(alignment: .leading, spacing: Space.xs) {
                if isAlone {
                    Text(.routeGetOn(ride.from.name)).textStyle(.bodyBold)
                }
                StatusLabel(ride.status.kind, Text(verbatim: ride.status.words))
                Text(.routeRideTime(Int((ride.seconds / 60).rounded())))
                    .textStyle(.smallSemiBold)
                    .foregroundStyle(.textSub)
            }
            .accessibilityElement(children: .combine)
        }
    }

    private var stops: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            Button {
                withAnimation(reduceMotion ? nil : .snappy(duration: 0.25)) { isOpen.toggle() }
            } label: {
                HStack(spacing: Space.s) {
                    Text(.routeStopsBetween(ride.between.count))
                    IconView(.caretDown, size: 16, growsLike: .subheadline)
                        .rotationEffect(.degrees(isOpen ? 180 : 0))
                }
            }
            .buttonStyle(.chip(isSelected: false, wraps: true))
            .accessibilityValue(Text(isOpen ? .routeStopsOpen : .routeStopsClosed))
            if isOpen {
                VStack(alignment: .leading, spacing: Space.m) {
                    ForEach(ride.between.indices, id: \.self) { index in
                        Text(verbatim: ride.between[index].name)
                            .textStyle(.bodySemiBold)
                            .onGeometryChange(for: CGFloat.self) {
                                $0.frame(in: .named(Self.space)).midY
                            } action: {
                                middles[index] = $0
                            }
                    }
                }
                .padding(.vertical, Space.xs)
            }
        }
    }
}
