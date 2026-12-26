import LoopiCore
import LoopiDesign
import SwiftUI

/// Finds the address of a place to save.
struct PlaceSearchView: View {
    /// What the place will be, if the rider said so already.
    let kind: SavedPlace.Kind?
    let city: City

    @State private var model = PlaceSearchModel(client: .ofTheApp)
    @State private var words = ""
    @State private var attempt = 0
    @Environment(RiderLocation.self) private var location

    var body: some View {
        CityScreen(name: title) {
            ScreenTitle(title)
            SearchField(words: $words, prompt: .placeSearch, isReady: true)
            NavigationLink(value: PlacePage(step: .pick(kind), city: city)) {
                HStack(spacing: Space.s) {
                    IconView(.mapTrifoldFill, size: 20)
                    Text(.pickTitle)
                }
            }
            .buttonStyle(.quiet)
            switch model.phase {
            case .waiting:
                Text(.placeSearchHint(city.name(in: .ofTheApp)))
                    .textStyle(.bodyText)
                    .foregroundStyle(.textSub)
                    .padding(.horizontal, Space.s)
            case .searching:
                ProgressView()
                    .frame(maxWidth: .infinity, minHeight: 120)
            case .failed(let error):
                LoadFailedView(error: error) { attempt += 1 }
            case .found(let places):
                if places.isEmpty { nothing } else { list(places) }
            }
        } footer: {
        }
        .scrollDismissesKeyboard(.immediately)
        .followingRider()
        .task(id: Work(words: words, attempt: attempt)) {
            await model.search(words, in: city, near: rider)
        }
    }

    private var title: Text {
        switch kind {
        case .home: Text(.savedAddHome)
        case .work: Text(.savedAddWork)
        default: Text(.placeAdd)
        }
    }

    private var rider: Coordinate? {
        location.position.flatMap { city.contains($0) ? $0 : nil }
    }

    private func list(_ places: [Place]) -> some View {
        VStack(spacing: 0) {
            ForEach(places) { place in
                if place.id != places.first?.id { RowLine() }
                NavigationLink(value: PlacePage(step: .add(place, as: kind), city: city)) {
                    HStack(spacing: Space.m) {
                        IconView(.mapPinFill, size: 22)
                        VStack(alignment: .leading, spacing: 0) {
                            Text(verbatim: place.name).textStyle(.bodyBold)
                            if !place.address.isEmpty {
                                Text(verbatim: place.address)
                                    .textStyle(.captionSemiBold)
                                    .foregroundStyle(.textSub)
                            }
                        }
                        .multilineTextAlignment(.leading)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        IconView(.caretRight, size: 18)
                    }
                    .padding(.vertical, Space.m)
                    .accessibilityElement(children: .combine)
                }
                .buttonStyle(.row)
            }
        }
        .padding(.horizontal, 18)
        .padding(.vertical, Space.xs)
        .glassCard()
    }

    private var nothing: some View {
        VStack(alignment: .leading, spacing: Space.xs) {
            Text(.linesNone).textStyle(.headingBold)
            Text(.placeNoneText)
                .textStyle(.bodyText)
                .foregroundStyle(.textSub)
        }
        .padding(Space.l)
        .frame(maxWidth: .infinity, alignment: .leading)
        .glassCard()
    }

    private struct Work: Hashable {
        let words: String
        let attempt: Int
    }
}
