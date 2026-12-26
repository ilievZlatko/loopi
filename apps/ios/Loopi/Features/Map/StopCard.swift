import LoopiAPI
import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// A stop on the map: its name, how far it is, and what leaves it next.
struct StopCard: View {
    let stop: Stop
    /// Every id of its pole.
    let ids: [Stop.ID]
    let city: City
    let rider: Coordinate?
    let follow: (MapChoice.Ride) -> Void
    let close: () -> Void

    @State private var model = StopModel(client: .ofTheApp, copies: .ofTheApp)
    @State private var attempt = 0
    @Environment(SavedStore.self) private var saved
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.verticalSizeClass) private var height

    var body: some View {
        MapCard(close: close) {
            HStack(alignment: .top, spacing: 0) {
                VStack(alignment: .leading, spacing: 0) {
                    Text(stop.name)
                        .textStyle(.headingBold)
                        .lineLimit(3)
                        .accessibilityAddTraits(.isHeader)
                    if let rider, city.contains(rider) {
                        StopDistance(walkingMinutes: stop.walkingMinutes(from: rider))
                    }
                }
                .frame(maxWidth: .infinity, minHeight: Size.tap, alignment: .leading)
                SaveButton(isSaved: saved.items.contains(stop: ids)) {
                    saved.change { $0.toggle(stop, ids: ids) }
                }
                .labelStyle(.namedIcon)
                .frame(minWidth: Size.tap, minHeight: Size.tap)
                .contentShape(.rect)
                .buttonStyle(.plain)
            }
        } content: {
            TimelineView(.periodic(from: .now, by: 5)) { timeline in
                departures(at: timeline.date)
            }
            .padding(.top, Space.s)
        } footer: {
            HStack(spacing: Space.s) {
                NavigationLink(
                    value: RoutesPage(trip: Trip(to: .place(TripPlace(stop))), city: city)
                ) {
                    HStack(spacing: Space.s) {
                        IconView(.pathFill, size: 20)
                        Text(.pickTo)
                    }
                }
                .buttonStyle(.main)
                timetable
            }
        }
        .task(id: Work(isActive: scenePhase == .active, attempt: attempt)) {
            if scenePhase == .active { await model.keepUpdating(ids, in: city) }
        }
    }

    private var timetable: some View {
        NavigationLink(value: TimetablePage(stop: stop, ids: ids, city: city)) {
            HStack(spacing: Space.s) {
                IconView(.calendarBlank, size: 20)
                Text(.statusTimetable)
            }
        }
        .buttonStyle(.quiet(on: .sheet))
    }

    @ViewBuilder private func departures(at now: Date) -> some View {
        switch model.phase {
        case .loading:
            loading
        case .failed(let error):
            failed(error)
        case .loaded(let answer):
            let current = answer.current(at: now)
            if answer.hasRunOut(at: now) {
                // Offline for long, or back in the app after hours.
                if let error = model.refreshError { failed(error) } else { loading }
            } else if current.departures.isEmpty {
                Text(.nowNoneText(stop.name))
                    .textStyle(.bodyText)
            } else {
                list(current, at: now)
            }
        }
    }

    private func list(_ answer: StopDepartures, at now: Date) -> some View {
        VStack(alignment: .leading, spacing: Space.s) {
            VStack(spacing: 0) {
                let next = answer.departures.prefix(height == .compact ? 2 : 5)
                ForEach(next) { departure in
                    if departure != next.first { RowLine() }
                    row(departure, at: now)
                }
            }
            if let refreshError = model.refreshError {
                let since = answer.at.pastTime(in: city.zone)
                Text(refreshError == .offline ? .nowDataOffline(since) : .nowDataStuck(since))
                    .textStyle(.captionSemiBold)
                    .foregroundStyle(.textSub)
            } else if answer.isFromEndedTimetable {
                Text(.nowDataEnded)
                    .textStyle(.captionSemiBold)
                    .foregroundStyle(.textSub)
            }
        }
    }

    /// A live vehicle can be followed on the map.
    @ViewBuilder private func row(_ departure: Departure, at now: Date) -> some View {
        let row = DepartureRow(departure: departure, now: now, timeZone: city.timeZone)
            .padding(.vertical, Space.s)
        if let ride = MapChoice.Ride(departure, from: ids) {
            Button {
                follow(ride)
            } label: {
                row
            }
            .buttonStyle(.row)
            .accessibilityHint(Text(.mapRideHint))
        } else {
            row
        }
    }

    private var loading: some View {
        ProgressView()
            .frame(maxWidth: .infinity, minHeight: 120)
    }

    private func failed(_ error: LoopiError) -> some View {
        NoteView(
            icon: error.icon, text: Text(error.title),
            action: (
                .actionRetry,
                {
                    model.startOver()
                    attempt += 1
                }
            ))
    }

    private struct Work: Hashable {
        let isActive: Bool
        let attempt: Int
    }
}
