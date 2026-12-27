import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// The rider's own places, stops and lines in this city.
struct SavedView: View {
    let city: City

    @State private var isChanging = false
    @Environment(SavedStore.self) private var saved
    @Environment(LinesModel.self) private var lines
    @Environment(MapModel.self) private var map
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        Group {
            if saved.items.isEmpty(in: city.id) {
                SavedNothing(city: city)
            } else {
                list
            }
        }
        .followingRider()
        .task(id: Work(city: city.id, isActive: isActive)) {
            if isActive { await lines.load(city) }
        }
        .task(id: Work(city: city.id, isActive: isActive)) {
            guard isActive else { return }
            map.open(city)
            await map.loadStops(of: city)
        }
    }

    private var isActive: Bool { scenePhase == .active }

    private var list: some View {
        let stops = saved.items.stops(in: city.id)
        let lines = savedLines
        let trips = saved.items.trips(in: city.id)
        return ScrollView {
            LazyVStack(alignment: .leading, spacing: Space.m) {
                HStack {
                    LinesHeading(text: .planPlaces)
                    Spacer(minLength: Space.s)
                    if !saved.items.places(in: city.id).isEmpty || !trips.isEmpty {
                        SmallLink(title: isChanging ? .savedChangeDone : .savedChange) {
                            isChanging.toggle()
                        }
                    }
                }
                PlaceTiles(city: city, isChanging: isChanging)
                if !trips.isEmpty {
                    LinesHeading(text: .savedTrips)
                    SavedTripRows(trips: trips, city: city, isChanging: isChanging)
                }
                if !stops.isEmpty {
                    LinesHeading(text: .linesStops)
                    ForEach(stops) { SavedStopCard(saved: $0, city: city) }
                }
                if !lines.isEmpty {
                    LinesHeading(text: .tabLines)
                    LineRows(
                        lines: lines, city: city,
                        showsMode: VehicleMode.shown(in: self.lines.all).count > 1,
                        news: self.lines.news)
                }
            }
            .padding(.horizontal, Space.l)
            .padding(.top, Space.s)
            .padding(.bottom, Space.xl)
        }
    }

    /// As the city has them today, or as they were when they were saved.
    private var savedLines: [Line] {
        saved.items.lines(in: city.id).map { line in
            lines.all.first { $0.id == line.id } ?? line
        }
    }

    private struct Work: Hashable {
        let city: City.ID
        let isActive: Bool
    }
}
