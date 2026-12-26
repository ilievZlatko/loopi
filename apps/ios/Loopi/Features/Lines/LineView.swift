import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// A line, one way: its stops with their next times, and where its vehicles are.
struct LineView: View {
    let page: LinePage

    @State private var model = LineModel(client: .ofTheApp, copies: .ofTheApp)
    @State private var day: ServiceDay?
    @State private var direction: LineDirection.ID?
    @State private var attempt = 0
    @Environment(RiderLocation.self) private var location
    @Environment(\.scenePhase) private var scenePhase
    @Environment(MapModel.self) private var map
    @Environment(AlertsModel.self) private var alerts
    @Environment(Navigator.self) private var navigator
    @Environment(SavedStore.self) private var saved

    init(page: LinePage) {
        self.page = page
        _direction = State(initialValue: page.direction)
    }

    var body: some View {
        CityScreen(name: name) {
            content
        } footer: {
            if case .loaded = model.phase, let way {
                Button {
                    map.choose(.line(way))
                    navigator.openMap()
                } label: {
                    HStack(spacing: Space.s) {
                        IconView(.mapTrifoldFill, size: 22)
                        Text(.lineMap)
                    }
                }
                .buttonStyle(.main)
                .controlSize(.large)
            }
        }
        .toolbar {
            // A saved line that is gone from the timetable can still be forgotten.
            if let line = model.latest?.line ?? savedLine {
                ToolbarItem(placement: .topBarTrailing) {
                    SaveButton(isSaved: savedLine != nil) { saved.change { $0.toggle(line) } }
                }
            }
        }
        .followingRider()
        .task(id: Work(question: question, isActive: scenePhase == .active, attempt: attempt)) {
            if scenePhase == .active { await model.keepUpdating(question, in: page.city) }
        }
        .task(id: scenePhase) {
            if scenePhase == .active { await alerts.keepUpdating(page.city) }
        }
        .onChange(of: model.phase) {
            // Which ways there are is known now.
            if let shown, shown.id != direction { direction = shown.id }
        }
    }

    private var savedLine: Line? { saved.items.lines.first { $0.id == page.lineID } }

    private var question: LineModel.Question {
        .init(line: page.lineID, day: day, direction: direction)
    }

    private var shown: LineDirection? { model.latest?.direction(direction) }

    private var name: Text {
        model.latest.map {
            Text(.nowDepartureLabel($0.line.name, shown?.destination ?? $0.line.to))
        } ?? Text(.tabLines)
    }

    private var way: MapChoice.Way? {
        guard let latest = model.latest, let shown else { return nil }
        return .init(line: latest.line, direction: shown.id, destination: shown.destination)
    }

    @ViewBuilder private var content: some View {
        if let latest = model.latest, let shown {
            LineTitle(
                line: latest.line.name, destination: shown.destination,
                turn: latest.opposite(of: shown.id).map { other in { direction = other.id } })
            days
            changes
        }
        switch model.phase {
        case .loading:
            ProgressView()
                .frame(maxWidth: .infinity, minHeight: 240)
        case .failed(let error):
            LoadFailedView(error: error) {
                model.startOver()
                attempt += 1
            }
        case .loaded(let line):
            notes(on: line)
            if let shown, shown.runs {
                LineStopsCard(
                    line: line, direction: shown, day: day,
                    vehicles: day == nil ? model.vehicles : nil, rider: rider, city: page.city)
            } else {
                NothingRunsCard(
                    title: day == nil ? .lineNoneToday : .lineNone, text: .lineNoneText)
            }
        }
    }

    /// Says that the city changed something on this line, and leads to it.
    private var changes: some View {
        ForEach(alerts.alerts(about: page.lineID, in: page.city)) { alert in
            let effect = String(localized: alert.effect.title)
            NoteView(
                icon: alert.effect.icon,
                text: alert.startName(in: page.city).map { Text(.alertsEffectFrom(effect, $0)) }
                    ?? Text(verbatim: effect),
                action: (
                    .alertsRead,
                    {
                        navigator[navigator.tab].append(AlertPage(alert: alert, city: page.city))
                    }
                ))
        }
    }

    private var days: some View {
        DayChips(day: $day, timeZone: page.city.zone)
    }

    @ViewBuilder private func notes(on line: LineDay) -> some View {
        if let error = model.refreshError {
            RefreshNote(error: error, since: line.askedAt, city: page.city)
        }
        if line.isFromEndedTimetable {
            NoteView(icon: .clock, text: Text(.nowDataEnded))
        }
    }

    private var rider: Coordinate? {
        location.position.flatMap { page.city.contains($0) ? $0 : nil }
    }

    private struct Work: Hashable {
        let question: LineModel.Question
        let isActive: Bool
        let attempt: Int
    }
}
