import LoopiCore
import LoopiDesign
import SwiftUI

/// Filters the lines by kind of vehicle. A city with one kind needs none.
struct ModeChips: View {
    let modes: [VehicleMode]
    @Binding var mode: VehicleMode?

    var body: some View {
        if modes.count > 1 {
            ChipRow {
                Button {
                    mode = nil
                } label: {
                    Text(.filterAll)
                }
                .buttonStyle(.chip(isSelected: mode == nil))
                ForEach(modes, id: \.self) { kind in
                    Button {
                        mode = kind
                    } label: {
                        Text(kind.name)
                    }
                    .buttonStyle(.chip(isSelected: mode == kind))
                }
            }
        }
    }
}

extension VehicleMode {
    var name: LocalizedStringResource {
        switch self {
        case .bus: .modeBus
        case .trolleybus: .modeTrolleybus
        case .tram: .modeTram
        case .metro: .modeMetro
        case .other: .modeOther
        }
    }

    /// The kinds that a city has.
    static func shown(in lines: [Line]) -> [VehicleMode] {
        let kinds = Set(lines.map(\.mode))
        return [.bus, .trolleybus, .tram, .metro, .other].filter(kinds.contains)
    }
}
