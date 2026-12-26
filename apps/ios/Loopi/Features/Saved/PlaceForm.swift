import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// What a place is to the rider and what they call it.
struct PlaceForm: View {
    private let id: SavedPlace.ID
    private let address: String
    private let location: Coordinate
    private let cityID: City.ID
    /// Whether the rider has it already.
    private let isSaved: Bool

    @State private var kind: SavedPlace.Kind
    @State private var name: String
    @State private var asksToRemove = false
    @FocusState private var isNaming: Bool
    @Environment(SavedStore.self) private var saved
    @Environment(Navigator.self) private var navigator

    init(place: Place, kind: SavedPlace.Kind?, city: City) {
        id = UUID()
        // The name of a house is its street and number: a part of the address.
        address = [place.name, place.address].filter { !$0.isEmpty }.joined(separator: ", ")
        location = place.location
        cityID = city.id
        isSaved = false
        _kind = State(initialValue: kind ?? .other)
        _name = State(initialValue: place.name)
    }

    init(changing place: SavedPlace, city: City) {
        id = place.id
        address = place.address
        location = place.location
        cityID = place.cityID
        isSaved = true
        _kind = State(initialValue: place.kind)
        _name = State(initialValue: place.name)
    }

    var body: some View {
        CityScreen(name: title) {
            ScreenTitle(title)
            Label {
                Text(verbatim: address).textStyle(.bodySemiBold)
            } icon: {
                IconView(.mapPinFill, size: 22)
            }
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassCard()
            kinds
            if !kind.isOnlyOne { nameField }
            if let replaced {
                NoteView(icon: .infoFill, text: Text(.placeReplaces(replaced.address)))
            }
            if isSaved { removeButton }
        } footer: {
            Button {
                saved.change { $0.put(place) }
                navigator[navigator.tab] = NavigationPath()
            } label: {
                Text(.savedSave)
            }
            .buttonStyle(.main)
            .controlSize(.large)
            .disabled(!place.isComplete)
        }
        .scrollDismissesKeyboard(.interactively)
    }

    private var title: Text { Text(isSaved ? .placeChange : .placeAdd) }

    private var place: SavedPlace {
        SavedPlace(
            id: id, kind: kind, name: kind.isOnlyOne ? String(localized: kind.name) : name,
            address: address, location: location, cityID: cityID)
    }

    /// The home, for example, that this one takes the place of.
    private var replaced: SavedPlace? {
        saved.items.onlyPlace(kind).flatMap { $0.id == id ? nil : $0 }
    }

    private var kinds: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            LinesHeading(text: .placeKind)
            WrapLayout {
                ForEach(SavedPlace.Kind.allCases, id: \.self) { other in
                    Button {
                        kind = other
                    } label: {
                        HStack(spacing: Space.s) {
                            IconView(other.icon, size: 18, growsLike: .subheadline)
                            Text(other.name)
                        }
                    }
                    .buttonStyle(.chip(isSelected: kind == other))
                }
            }
        }
    }

    private var nameField: some View {
        VStack(alignment: .leading, spacing: Space.s) {
            LinesHeading(text: .placeName)
            TextField(text: $name) { Text(.placeName) }
                .textStyle(.rowMedium)
                .submitLabel(.done)
                .focused($isNaming)
                .padding(.horizontal, 18)
                .frame(minHeight: Size.button)
                .glass(.clear, in: .rect(cornerRadius: Radius.card))
                .contentShape(.rect)
                .onTapGesture { isNaming = true }
        }
    }

    private var removeButton: some View {
        Button {
            asksToRemove = true
        } label: {
            HStack(spacing: Space.s) {
                IconView(.trash, size: 20)
                Text(.placeRemove)
            }
        }
        .buttonStyle(.quiet)
        .confirmationDialog(
            Text(.placeRemoveQuestion), isPresented: $asksToRemove, titleVisibility: .visible
        ) {
            Button(.placeRemove, role: .destructive) {
                saved.change { $0.remove(id) }
                navigator[navigator.tab] = NavigationPath()
            }
        }
    }
}
