import LoopiCore
import LoopiDesign
import SwiftUI

/// A saved stop with what leaves it next. Opens its timetable.
struct SavedStopCard: View {
    let saved: SavedStop
    let city: City

    @State private var model = StopModel(client: .ofTheApp, copies: .ofTheApp)
    @Environment(RiderLocation.self) private var location
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        NavigationLink(value: TimetablePage(stop: saved.stop, ids: saved.ids, city: city)) {
            VStack(alignment: .leading, spacing: Space.s) {
                VStack(alignment: .leading, spacing: 0) {
                    Text(saved.stop.name)
                        .textStyle(.headingSmall)
                    if let rider = location.position, city.contains(rider) {
                        StopDistance(walkingMinutes: saved.stop.walkingMinutes(from: rider))
                    }
                }
                TimelineView(.periodic(from: .now, by: 5)) { timeline in
                    VStack(alignment: .leading, spacing: Space.s) {
                        departures(at: timeline.date)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            .multilineTextAlignment(.leading)
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassCard()
        }
        .buttonStyle(.row)
        .task(id: Work(ids: saved.ids, isActive: scenePhase == .active)) {
            if scenePhase == .active { await model.keepUpdating(saved.ids, in: city) }
        }
    }

    @ViewBuilder private func departures(at now: Date) -> some View {
        switch model.phase {
        case .loading:
            loading
        case .failed(let error):
            failed(error)
        case .loaded(let answer):
            let next = answer.current(at: now).departures.prefix(2)
            if answer.hasRunOut(at: now) {
                if let error = model.refreshError { failed(error) } else { loading }
            } else if next.isEmpty {
                Text(.nowNoneText(saved.stop.name)).textStyle(.bodyText)
            } else {
                VStack(spacing: 0) {
                    ForEach(next) { departure in
                        RowLine()
                        DepartureRow(departure: departure, now: now, timeZone: city.timeZone)
                            .padding(.vertical, Space.s)
                    }
                }
                if let error = model.refreshError {
                    let since = answer.at.pastTime(in: city.zone)
                    caption(error == .offline ? .nowDataOffline(since) : .nowDataStuck(since))
                } else if answer.isFromEndedTimetable {
                    caption(.nowDataEnded)
                }
            }
        }
    }

    private var loading: some View {
        ProgressView().frame(maxWidth: .infinity, minHeight: 100)
    }

    private func failed(_ error: LoopiError) -> some View {
        HStack(spacing: Space.s) {
            IconView(error.icon, size: 20)
            Text(error.title)
                .textStyle(.smallSemiBold)
        }
    }

    private func caption(_ text: LocalizedStringResource) -> some View {
        Text(text)
            .textStyle(.captionSemiBold)
            .foregroundStyle(.textSub)
    }

    private struct Work: Hashable {
        let ids: [Stop.ID]
        let isActive: Bool
    }
}
