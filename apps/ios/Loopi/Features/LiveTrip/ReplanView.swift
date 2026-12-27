import LoopiCore
import LoopiDesign
import SwiftUI

/// The rider missed their vehicle or left the route: what gets them there now.
struct ReplanView: View {
    let replan: TripModel.Replan
    let trip: Trip
    let city: City

    @State private var model = RoutesModel(client: .ofTheApp)
    @State private var attempt = 0
    @Environment(TripModel.self) private var trips
    @Environment(\.scenePhase) private var scenePhase

    /// More would be a list to study, at a stop.
    private static let most = 3

    var body: some View {
        TimelineView(.periodic(from: .now, by: 5)) { timeline in
            let ways = self.ways(at: timeline.date)
            ScrollView {
                VStack(alignment: .leading, spacing: Space.l) {
                    header
                    content(ways, at: timeline.date)
                }
                .padding(.horizontal, Space.l)
                .padding(.bottom, Space.xl)
                .frame(maxWidth: 560, alignment: .leading)
                .frame(maxWidth: .infinity)
            }
            .safeAreaInset(edge: .top, spacing: 0) { close }
            .safeAreaInset(edge: .bottom, spacing: 0) { buttons(for: ways.first) }
        }
        .background { AuraBackground() }
        .task(id: Work(attempt: attempt, isActive: scenePhase == .active)) {
            if scenePhase == .active { await model.keepUpdating(at: .now) { ends } }
        }
    }

    private var ends: RoutesModel.Ends? {
        guard let end = trip.to.place?.location else { return nil }
        return .init(start: start, end: end)
    }

    /// The stop where the vehicle left them, or where they are.
    private var start: Coordinate {
        switch replan {
        case .missed(let ride): ride.from.location
        case .offRoute(let place): place
        }
    }

    private func ways(at now: Date) -> [Journey] {
        guard case .loaded(let answer) = model.phase else { return [] }
        let missed: String? = if case .missed(let ride) = replan { ride.tripID } else { nil }
        return Array(
            answer.current(at: now).filter { $0.rides.first?.tripID != missed || missed == nil }
                .prefix(Self.most))
    }

    // MARK: Words

    private var close: some View {
        HStack {
            Button(action: trips.closeReplan) {
                Label {
                    Text(.actionClose)
                } icon: {
                    IconView(.x, size: 22)
                }
            }
            .buttonStyle(.round)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            Text(.tripNoProblem)
                .textStyle(.titleLight)
                .accessibilityAddTraits(.isHeader)
            Group {
                switch replan {
                case .missed(let ride): Text(.tripMissedText(ride.line, trip.to.title))
                case .offRoute: Text(.tripOffNew(trip.to.title))
                }
            }
            .textStyle(.bodyText)
            .foregroundStyle(.textSub)
        }
        .padding(.horizontal, Space.s)
    }

    // MARK: The ways

    @ViewBuilder private func content(_ ways: [Journey], at now: Date) -> some View {
        switch model.phase {
        case .loading:
            ProgressView().frame(maxWidth: .infinity, minHeight: 200)
        case .failed(let error):
            LoadFailedView(error: error) {
                model.startOver()
                attempt += 1
            }
        case .loaded:
            if let best = ways.first {
                card(best, at: now)
                if ways.count > 1 { others(ways.dropFirst(), at: now) }
            } else {
                VStack(alignment: .leading, spacing: Space.xs) {
                    Text(.routesNoneTitle).textStyle(.rowBold)
                    Text(.routesNoneText).textStyle(.smallSemiBold)
                        .foregroundStyle(.textSub)
                }
                .padding(Space.l)
                .frame(maxWidth: .infinity, alignment: .leading)
                .glassCard()
            }
        }
    }

    private func card(_ journey: Journey, at now: Date) -> some View {
        VStack(alignment: .leading, spacing: Space.s) {
            Text(.routeBeThere(journey.end.tripTime(in: city, seenAt: now)))
                .textStyle(.titleLight)
            RouteStatus(journey: journey, now: now, city: city, saysWhen: true)
            JourneyBar(journey, isLarge: true)
            if !journey.rides.isEmpty {
                Text(verbatim: journey.summary).textStyle(.smallSemiBold)
            }
        }
        .padding(Space.l)
        .frame(maxWidth: .infinity, alignment: .leading)
        .glassCard()
        .accessibilityElement(children: .combine)
    }

    private func others(_ ways: ArraySlice<Journey>, at now: Date) -> some View {
        VStack(spacing: 0) {
            ForEach(ways) { journey in
                if journey.id != ways.first?.id { RowLine() }
                Button {
                    start(journey)
                } label: {
                    HStack(spacing: Space.m) {
                        VStack(alignment: .leading, spacing: Space.xs) {
                            Text(name(of: journey, at: now)).textStyle(.bodyBold)
                            Text(.routeBeThere(journey.end.tripTime(in: city, seenAt: now)))
                                .textStyle(.captionSemiBold)
                                .foregroundStyle(.textSub)
                        }
                        .multilineTextAlignment(.leading)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        IconView(.caretRight, size: 18)
                    }
                    .padding(.vertical, Space.m)
                    .contentShape(.rect)
                }
                .buttonStyle(.row)
            }
        }
        .padding(.horizontal, Space.l)
        .glassCard()
    }

    private func name(of journey: Journey, at now: Date) -> LocalizedStringResource {
        guard let first = journey.rides.first else { return .tripWalkAll }
        let time = first.start.tripTime(in: city, seenAt: now)
        if case .missed(let ride) = replan, ride.lineID == first.lineID, journey.changes == 0 {
            return .tripAgain(first.line, time)
        }
        return .tripOther(journey.lineNames, time)
    }

    private func buttons(for best: Journey?) -> some View {
        VStack(spacing: Space.s) {
            if let best {
                Button {
                    start(best)
                } label: {
                    if let ride = best.rides.first {
                        Text(.routeGo(ride.line))
                    } else {
                        Text(.routeGoOnFoot)
                    }
                }
                .buttonStyle(.main)
            }
            Button(.tripEnd, action: trips.end)
                .buttonStyle(.quiet(on: .sheet))
        }
        .controlSize(.large)
        .frame(maxWidth: 560)
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
    }

    private func start(_ journey: Journey) {
        guard case .loaded(let answer) = model.phase else { return }
        let from: Trip.End =
            switch replan {
            case .missed(let ride): .place(TripPlace(ride.from))
            case .offRoute: .rider
            }
        trips.start(
            journey, of: Trip(from: from, to: trip.to), in: city,
            isFromEndedTimetable: answer.isFromEndedTimetable)
    }

    private struct Work: Hashable {
        let attempt: Int
        let isActive: Bool
    }
}
