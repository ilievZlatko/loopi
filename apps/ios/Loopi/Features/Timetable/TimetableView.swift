import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// Everything that leaves a stop on a day, by the timetable, line by line.
struct TimetableView: View {
    let page: TimetablePage

    /// The lines to show.
    private enum Filter: Hashable {
        case all
        case line(Line.ID)
    }

    @State private var model = TimetableModel(client: .ofTheApp, copies: .ofTheApp)
    @State private var day: ServiceDay?
    /// `nil` until the rider picks one.
    @State private var filter: Filter?
    @State private var attempt = 0
    @Environment(SavedStore.self) private var saved

    init(page: TimetablePage) {
        self.page = page
        _day = State(initialValue: page.day)
        _filter = State(initialValue: page.lineID.map(Filter.line))
    }

    var body: some View {
        CityScreen(name: Text(page.stop.name)) {
            Text(page.stop.name)
                .textStyle(.titlePlace)
                .accessibilityAddTraits(.isHeader)
                .padding(.horizontal, Space.s)
            DayChips(day: $day, timeZone: page.city.zone)
            switch model.phase {
            case .loading:
                ProgressView()
                    .frame(maxWidth: .infinity, minHeight: 240)
            case .failed(let error):
                LoadFailedView(error: error) { attempt += 1 }
            case .loaded(let timetable):
                if let error = model.refreshError {
                    RefreshNote(error: error, since: model.askedAt, city: page.city)
                }
                TimelineView(.everyMinute) { timeline in
                    loaded(timetable, at: timeline.date)
                }
            }
        } footer: {
        }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                SaveButton(isSaved: saved.items.contains(stop: page.ids)) {
                    saved.change { $0.toggle(page.stop, ids: page.ids) }
                }
            }
        }
        .task(id: Work(day: day, attempt: attempt)) { await model.load(page.ids, on: shownDay) }
    }

    private var shownDay: ServiceDay { day ?? ServiceDay(of: .now, in: page.city.zone) }

    private func loaded(_ timetable: StopDay, at now: Date) -> some View {
        let shown = filter ?? firstFilter(of: timetable, at: now)
        let lineID: Line.ID? = if case .line(let id) = shown { id } else { nil }
        let tables = timetable.tables(of: lineID, in: page.city.zone)
        return VStack(alignment: .leading, spacing: Space.l) {
            if timetable.lines.count > 1 {
                ChipRow {
                    Button {
                        filter = .all
                    } label: {
                        Text(.filterAll)
                    }
                    .buttonStyle(.chip(isSelected: shown == .all))
                    ForEach(timetable.lines) { line in
                        Button {
                            filter = .line(line.id)
                        } label: {
                            Text(verbatim: line.name)
                        }
                        .buttonStyle(.chip(isSelected: shown == .line(line.id)))
                        .accessibilityLabel(Text(.lineName(line.name)))
                    }
                }
            }
            if timetable.isFromEndedTimetable {
                NoteView(icon: .clock, text: Text(.nowDataEnded))
            }
            if tables.isEmpty {
                NothingRunsCard(
                    title: day == nil ? .lineNoneToday : .lineNone, text: .timetableNoneText)
            }
            ForEach(tables) { table in
                TimetableCard(
                    table: table, day: shownDay, now: day == nil ? now : nil,
                    timeZone: page.city.timeZone)
            }
        }
    }

    /// The line that leaves next: most likely the one they wait for.
    private func firstFilter(of timetable: StopDay, at now: Date) -> Filter {
        let next = timetable.departures.first { $0.scheduledTime >= now }
        return (next?.lineID ?? timetable.lines.first?.id).map(Filter.line) ?? .all
    }

    private struct Work: Hashable {
        let day: ServiceDay?
        let attempt: Int
    }
}
