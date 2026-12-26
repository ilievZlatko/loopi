import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// Every line of the city, and a search for lines and stops.
struct LinesView: View {
    let city: City

    @State private var words = ""
    @State private var mode: VehicleMode?
    @State private var attempt = 0
    @Environment(LinesModel.self) private var model
    @Environment(MapModel.self) private var map
    @Environment(SavedStore.self) private var saved
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        Group {
            switch model.phase {
            case .loading:
                ProgressView()
            case .failed(let error):
                LoadFailedView(error: error) {
                    model.startOver()
                    attempt += 1
                }
                .padding(Space.l)
            case .loaded(let lines):
                if lines.isEmpty {
                    EmptyScreen(icon: .rowsFill, title: Text(.linesEmpty), text: .linesEmptyText)
                } else {
                    list(lines)
                }
            }
        }
        .onChange(of: city.id) {
            words = ""
            mode = nil
        }
        .task(id: Work(city: city.id, isActive: isActive, attempt: attempt)) {
            if isActive { await model.load(city) }
        }
        .task(id: Work(city: city.id, isActive: isActive && isSearching, attempt: 0)) {
            guard isActive, isSearching else { return }
            map.open(city)
            await map.loadStops(of: city)
        }
    }

    private var isActive: Bool { scenePhase == .active }
    private var isSearching: Bool { !LineSearch(words).isEmpty }

    private func list(_ all: [Line]) -> some View {
        let search = LineSearch(words)
        let modes = VehicleMode.shown(in: all)
        let lines = search.lines(in: all, mode: mode)
        let own = search.isEmpty ? lines.filter { saved.items.contains(line: $0.id) } : []
        let stops = mode == nil ? search.stops(in: map.poles.stops) : []
        return ScrollView {
            LazyVStack(alignment: .leading, spacing: Space.m) {
                SearchField(words: $words, prompt: .linesSearch)
                ModeChips(modes: modes, mode: $mode)
                if let error = model.refreshError {
                    RefreshNote(error: error, since: model.askedAt, city: city)
                }
                if !own.isEmpty {
                    LinesHeading(text: .linesYours)
                    rows(own, showsMode: modes.count > 1)
                }
                if !lines.isEmpty {
                    LinesHeading(text: search.isEmpty ? .linesAll : .tabLines)
                    rows(lines, showsMode: modes.count > 1)
                }
                if !stops.isEmpty {
                    LinesHeading(text: .linesStops)
                    StopRows(stops: stops, city: city)
                }
                if lines.isEmpty, stops.isEmpty { nothing }
            }
            .padding(.horizontal, Space.l)
            .padding(.top, Space.s)
            .padding(.bottom, Space.xl)
        }
        .scrollDismissesKeyboard(.immediately)
    }

    private func rows(_ lines: [Line], showsMode: Bool) -> some View {
        LineRows(lines: lines, city: city, showsMode: showsMode, news: model.news)
    }

    @ViewBuilder private var nothing: some View {
        if mode == nil, map.poles.stops.isEmpty, map.stopsError == nil {
            // The stops are still on their way.
            ProgressView()
                .frame(maxWidth: .infinity, minHeight: 120)
        } else {
            VStack(alignment: .leading, spacing: Space.xs) {
                Text(.linesNone).textStyle(.headingBold)
                Text(.linesNoneText)
                    .textStyle(.bodyText)
                    .foregroundStyle(.textSub)
            }
            .padding(Space.l)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassCard()
        }
    }

    private struct Work: Hashable {
        let city: City.ID
        let isActive: Bool
        let attempt: Int
    }
}
