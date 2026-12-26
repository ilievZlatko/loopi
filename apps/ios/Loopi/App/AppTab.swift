import LoopiDesign
import SwiftUI

enum AppTab: CaseIterable {
    case now, map, lines, saved

    var title: LocalizedStringResource {
        switch self {
        case .now: .tabNow
        case .map: .tabMap
        case .lines: .tabLines
        case .saved: .tabSaved
        }
    }

    /// Now shows the stop's name there. The map says itself what it is, and its
    /// names would run into a title.
    var hasTitle: Bool { self != .now && self != .map }

    /// Whether the bell stands beside the profile circle.
    var hasBell: Bool { self == .now || self == .lines }

    /// Filled for the chosen tab only: the system's own mark, a slightly darker
    /// glass, is hard to see.
    func icon(isSelected: Bool) -> Icon {
        switch self {
        case .now: isSelected ? .clockFill : .clock
        case .map: isSelected ? .mapTrifoldFill : .mapTrifold
        case .lines: isSelected ? .rowsFill : .rows
        case .saved: isSelected ? .bookmarkSimpleFill : .bookmarkSimple
        }
    }
}
