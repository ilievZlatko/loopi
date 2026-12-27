import LoopiCore
import LoopiDesign
import SwiftUI

/// The trip on the map or as a list of stops.
struct LiveTripScreen: View {
    private enum Page: CaseIterable {
        case map, stops

        var title: LocalizedStringResource {
            switch self {
            case .map: .tabMap
            case .stops: .linesStops
            }
        }
    }

    let live: LiveTrip
    let moment: TripMoment

    @State private var page = Page.map
    @Environment(TripModel.self) private var trips
    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        Group {
            switch page {
            case .map: LiveTripMap(live: live, moment: moment)
            case .stops: LiveTripStops(live: live, moment: moment)
            }
        }
        .safeAreaInset(edge: .top, spacing: 0) { bar }
    }

    private var bar: some View {
        let glass = page == .map ? AuraGlass.sheet : .clear
        return VStack(spacing: Space.s) {
            HStack(spacing: Space.m) {
                Button {
                    trips.isOpen = false
                } label: {
                    Label {
                        Text(.tripHide)
                    } icon: {
                        IconView(.caretDown, size: 22)
                    }
                }
                .buttonStyle(.round(on: glass))
                if textSize.isAccessibilitySize {
                    Spacer(minLength: 0)
                } else {
                    pages(on: glass)
                    // As wide as the button, so that the switch stands in the middle.
                    Color.clear.frame(width: Size.round, height: 0)
                }
            }
            if textSize.isAccessibilitySize { pages(on: glass) }
            #if DEBUG
                SpeedChips()
            #endif
        }
        .padding(.horizontal, Space.l)
        .padding(.vertical, Space.s)
    }

    private func pages(on glass: AuraGlass) -> some View {
        PillSwitch(Page.allCases, chosen: $page, on: glass) { Text($0.title) }
            .frame(maxWidth: .infinity)
    }
}
