import Observation
import SwiftUI

/// Which tab is open, and what in it.
@MainActor @Observable
final class Navigator {
    var tab = AppTab.now
    /// Whether the trip planner is open, over any tab.
    var isPlanning = false
    private var paths: [AppTab: NavigationPath] = [:]

    subscript(tab: AppTab) -> NavigationPath {
        get { paths[tab] ?? NavigationPath() }
        set { paths[tab] = newValue }
    }

    /// Goes to the map itself, not to a page that was open there.
    func openMap() {
        self[.map] = NavigationPath()
        tab = .map
    }
}
