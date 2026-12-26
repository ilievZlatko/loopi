import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// Opens the trip planner. Beside it, one tap gives the best way home.
struct WhereToBar: View {
    let city: City
    var glass = AuraGlass.clear

    @Environment(SavedStore.self) private var saved
    @Environment(Navigator.self) private var navigator

    var body: some View {
        HStack(spacing: Space.s) {
            Button {
                navigator.isPlanning = true
            } label: {
                HStack(spacing: Space.m) {
                    IconView(.magnifyingGlass, size: 24)
                    Text(.planWhere)
                        .textStyle(.rowBold)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .frame(minHeight: Size.tap)
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            if hasHome { homeButton }
        }
        .foregroundStyle(.textInk)
        .padding(.leading, 18)
        .padding(.trailing, 6)
        .padding(.vertical, 6)
        .glass(glass, in: .rect(cornerRadius: Radius.card))
    }

    private var home: SavedPlace? { saved.items.onlyPlace(.home) }

    /// Somebody at home in another city can't go there from this one.
    private var hasHome: Bool { home == nil || home?.cityID == city.id }

    private var homeButton: some View {
        Button {
            if let home {
                navigator[navigator.tab].append(
                    RoutesPage(trip: Trip(to: .place(TripPlace(home))), city: city))
            } else {
                navigator[navigator.tab].append(PlacePage(step: .search(.home), city: city))
            }
        } label: {
            HStack(spacing: Space.s) {
                IconView(.houseFill, size: 20, growsLike: .subheadline)
                Text(.placeHome).textStyle(.smallBold)
            }
            .padding(.horizontal, Space.l)
            .frame(minHeight: 46)
            .background(.surfaceSheet, in: .capsule)
            .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(.planHome))
    }
}
