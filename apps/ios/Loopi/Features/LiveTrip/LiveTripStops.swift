import LoopiCore
import LoopiDesign
import SwiftUI

/// The trip as a list: how long still, and every stop until the rider's.
struct LiveTripStops: View {
    let live: LiveTrip
    let moment: TripMoment

    @State private var middles: [Stop.ID: CGFloat] = [:]
    @Environment(TripModel.self) private var trips
    @Environment(\.dynamicTypeSize) private var textSize
    @ScaledMetric(relativeTo: .body) private var row: CGFloat = 76

    nonisolated private static let space = "trip-stops"
    private static let head = TripRail.vehicle + Space.xl

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.l) {
                header
                TripNotes(live: live, moment: moment, glass: .clear)
                if let ride { stops(of: ride) }
                if let after { NextStep(leg: after, to: live.trip.to.title, city: live.city) }
            }
            .padding(.horizontal, Space.l)
            .padding(.top, Space.s)
            .padding(.bottom, Space.xl)
            .frame(maxWidth: 560, alignment: .leading)
            .frame(maxWidth: .infinity)
        }
        .scrollIndicators(.hidden)
        .safeAreaInset(edge: .bottom, spacing: 0) { buttons }
        .background { AuraBackground() }
    }

    // MARK: How long

    private var header: some View {
        VStack(alignment: .leading, spacing: Space.xs) {
            Group {
                if let glance = trips.glance {
                    if glance.kind == .leave || glance.kind == .walk || glance.kind == .wait {
                        MinutesText(minutesLeft: Double(glance.minutes))
                    } else if isSure {
                        Text(.timeMinutes(glance.minutes))
                    } else {
                        Text(.tripAbout(glance.minutes))
                    }
                }
            }
            .textStyle(.minutesLarge)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            if case .ride(let ride) = moment.step {
                Text(.tripHeader(ride.to.name, ride.line)).textStyle(.rowBold)
            } else if let glance = trips.glance {
                Text(glance.title).textStyle(.rowBold)
            }
        }
        .padding(.horizontal, Space.s)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
    }

    private var isSure: Bool { ride?.certainty == .live }

    // MARK: The stops

    /// The one they are on, or the next one.
    private var ride: JourneyRide? { moment.step.ride ?? firstRide }

    private var firstRide: JourneyRide? {
        if case .leave = moment.step { moment.journey.rides.first } else { nil }
    }

    /// What comes after that ride.
    private var after: JourneyLeg? {
        let legs = moment.journey.legs
        guard let ride else { return moment.leg < legs.count ? legs[moment.leg] : nil }
        guard let index = legs.firstIndex(where: { $0.ride?.tripID == ride.tripID }),
            index + 1 < legs.count
        else { return nil }
        return legs[index + 1]
    }

    private func stops(of ride: JourneyRide) -> some View {
        let isRiding = moment.step == .ride(ride)
        let ahead: [(stop: Stop, time: Date?)] =
            isRiding
            ? moment.stopsAhead.map { ($0.stop, $0.time) }
            : ride.between.map { ($0, nil) } + [(ride.to, ride.end)]
        return HStack(alignment: .top, spacing: Space.xl) {
            TripRail(
                ride.mode, isLive: ride.certainty == .live, bottom: TripRail.vehicle,
                stops: ahead.compactMap { middles[$0.stop.id] })
            VStack(alignment: .leading, spacing: 0) {
                VStack(alignment: .leading, spacing: Space.xs) {
                    if !isRiding {
                        Text(.routeGetOn(ride.from.name)).textStyle(.rowBold)
                        Text(
                            .tripLeaves(
                                ride.line, ride.start.clockTime(in: live.city.timeZone))
                        )
                        .textStyle(.smallSemiBold)
                    }
                    status(of: ride)
                }
                .frame(minHeight: Self.head, alignment: isRiding ? .bottomLeading : .center)
                .padding(.bottom, isRiding ? Space.s : 0)
                .accessibilityElement(children: .combine)
                ForEach(ahead, id: \.stop.id) { stop, time in
                    stopRow(stop, at: time, isLast: stop.id == ride.to.id)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .coordinateSpace(.named(Self.space))
        }
    }

    @ViewBuilder private func status(of ride: JourneyRide) -> some View {
        if ride.certainty == .live, ride.minutesLate < LiveStatus.late {
            StatusLabel(.live, Text(.tripLiveOnTime))
        } else {
            StatusLabel(ride.status.kind, Text(verbatim: ride.status.words))
        }
    }

    private func stopRow(_ stop: Stop, at time: Date?, isLast: Bool) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(verbatim: stop.name)
                .textStyle(isLast ? .headingSmall : .rowSemiBold)
            Group {
                if isLast, let time {
                    let clock = time.clockTime(in: live.city.timeZone)
                    Text(isSure ? .tripGetOffTime(clock) : .tripGetOffAbout(clock))
                } else if let time {
                    MinutesText(minutesLeft: time.timeIntervalSince(moment.at) / 60)
                }
            }
            .textStyle(.smallSemiBold)
            .foregroundStyle(.textSub)
        }
        .frame(minHeight: row)
        .onGeometryChange(for: CGFloat.self) {
            $0.frame(in: .named(Self.space)).midY
        } action: {
            middles[stop.id] = $0
        }
        .accessibilityElement(children: .combine)
    }

    // MARK: Buttons

    private var buttons: some View {
        let row =
            textSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(spacing: Space.s)) : AnyLayout(HStackLayout(spacing: Space.s))
        return row {
            if moment.step.ride != nil, live.trip.to.place != nil {
                Button(.tripMissed, action: trips.missIt)
            }
            Button(.tripEnd, action: trips.end)
        }
        .buttonStyle(.quiet(on: .sheet))
        .controlSize(.large)
        .frame(maxWidth: 560)
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
    }
}
