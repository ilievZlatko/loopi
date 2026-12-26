import LoopiAPI
import LoopiCore
import LoopiStore
import SwiftUI

extension View {
    /// Keeps the rider's saved lines and stops as the city has them today, and
    /// their next timetables on the phone.
    func keepingSavedItems(of city: City) -> some View {
        modifier(KeepingSavedItems(city: city))
    }
}

private struct KeepingSavedItems: ViewModifier {
    let city: City

    @Environment(SavedStore.self) private var saved
    @Environment(MapModel.self) private var map
    @Environment(LinesModel.self) private var lines
    @Environment(\.scenePhase) private var scenePhase

    func body(content: Content) -> some View {
        content
            .onChange(of: map.poles) { saved.change { $0.update(from: map.poles) } }
            .onChange(of: lines.phase) { saved.change { $0.update(from: lines.all) } }
            .task(id: Work(lineIDs: lineIDs, poles: poles, isActive: scenePhase == .active)) {
                guard scenePhase == .active else { return }
                await SavedTimetables(client: .ofTheApp, copies: .ofTheApp)
                    .renew(lines: lineIDs, poles: poles, in: city)
            }
    }

    private var lineIDs: [Line.ID] { saved.items.lines(in: city.id).map(\.id) }
    private var poles: [[Stop.ID]] { saved.items.stops(in: city.id).map(\.ids) }

    private struct Work: Hashable {
        let lineIDs: [Line.ID]
        let poles: [[Stop.ID]]
        let isActive: Bool
    }
}
