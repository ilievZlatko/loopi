import Foundation
import LoopiCore
import Testing

struct SavedItemsTests {
    private var items = SavedItems()

    @Test mutating func savesALineAndForgetsIt() {
        items.toggle(line("varna:17", isLive: true))
        #expect(items.contains(line: "varna:17"))
        // What was live once isn't news later.
        #expect(items.lines.map(\.isLive) == [false])

        items.toggle(line("varna:17", isLive: false))
        #expect(items == SavedItems())
    }

    @Test mutating func knowsAPoleByAnyOfItsIds() {
        items.toggle(stop("sofia:A1"), ids: ["sofia:A1", "sofia:TB1"])
        #expect(items.contains(stop: ["sofia:TB1"]))
        #expect(!items.contains(stop: ["sofia:A2"]))

        items.toggle(stop("sofia:TB1"), ids: ["sofia:TB1", "sofia:A1"])
        #expect(items.stops.isEmpty)
    }

    @Test mutating func keepsTheCitiesApart() {
        items.toggle(line("varna:17"))
        items.toggle(stop("sofia:A1"), ids: ["sofia:A1"])
        items.put(place(.home, in: "burgas"))
        #expect(items.lines(in: "varna").map(\.id) == ["varna:17"])
        #expect(items.lines(in: "sofia").isEmpty)
        #expect(items.stops(in: "sofia").map(\.id) == ["sofia:A1"])
        #expect(items.cities == ["varna", "sofia", "burgas"])
        #expect(items.isEmpty(in: "plovdiv"))
        #expect(!items.isEmpty(in: "burgas"))
    }

    @Test mutating func hasOneHomeButManyOtherPlaces() {
        items.put(place(.home, name: "Old", in: "varna"))
        items.put(place(.home, name: "New", in: "sofia"))
        items.put(place(.other, name: "Grandma", in: "varna"))
        items.put(place(.other, name: "Beach", in: "varna"))
        #expect(items.onlyPlace(.home)?.name == "New")
        #expect(items.onlyPlace(.other) == nil)
        #expect(items.places(in: "varna").map(\.name) == ["Grandma", "Beach"])
    }

    @Test mutating func showsHomeAndWorkFirst() {
        for kind in [SavedPlace.Kind.other, .gym, .work, .home] {
            items.put(place(kind, name: kind.rawValue, in: "varna"))
        }
        #expect(items.places(in: "varna").map(\.kind) == [.home, .work, .gym, .other])
    }

    @Test mutating func changesAPlaceWhereItStands() {
        let first = place(.other, name: "Grandma", in: "varna")
        items.put(first)
        items.put(place(.other, name: "Beach", in: "varna"))
        items.put(
            SavedPlace(
                id: first.id, kind: .other, name: "Grandpa", address: "", location: somewhere,
                cityID: "varna"))
        #expect(items.places.map(\.name) == ["Grandpa", "Beach"])

        items.remove(first.id)
        #expect(items.places.map(\.name) == ["Beach"])
    }

    @Test mutating func takesNoPlaceWithoutAName() {
        items.put(place(.other, name: "  ", in: "varna"))
        #expect(items.places.isEmpty)
        #expect(
            place(.other, name: String(repeating: "a", count: 90), in: "varna").name.count == 60)
    }

    @Test mutating func takesOverNewNamesAndIds() {
        items.toggle(stop("sofia:TB1", "Стара"), ids: ["sofia:TB1"])
        items.toggle(stop("sofia:A9", "Gone"), ids: ["sofia:A9"])
        items.toggle(line("sofia:A5"))
        items.update(from: StopPoles([stop("sofia:A1", "New"), stop("sofia:TB1", "New")]))
        items.update(from: [line("sofia:A5", to: "Airport", isLive: true)])

        #expect(items.stops.map(\.stop.name) == ["New", "Gone"])
        #expect(items.stops.first?.ids == ["sofia:A1", "sofia:TB1"])
        #expect(items.lines == [line("sofia:A5", to: "Airport")])
    }

    /// Before the city's stops have come, nothing is known about them.
    @Test mutating func keepsItsStopsWhenTheCityHasNone() {
        items.toggle(stop("sofia:A1"), ids: ["sofia:A1", "sofia:TB1"])
        let before = items
        items.update(from: StopPoles())
        #expect(items == before)
    }

    @Test func readsAKindOfPlaceFromANewerVersion() throws {
        let kind = try JSONDecoder().decode([SavedPlace.Kind].self, from: Data(#"["kennel"]"#.utf8))
        #expect(kind == [.other])
    }

    private let somewhere = Coordinate(latitude: 43.2, longitude: 27.9)

    private func line(_ id: String, to: String = "B", isLive: Bool = false) -> Line {
        Line(id: id, name: "17", mode: .bus, from: "A", to: to, isLive: isLive)
    }

    private func stop(_ id: String, _ name: String = "Stop") -> Stop {
        Stop(id: id, name: name, location: somewhere)
    }

    private func place(_ kind: SavedPlace.Kind, name: String = "Place", in city: City.ID)
        -> SavedPlace
    {
        SavedPlace(kind: kind, name: name, address: "", location: somewhere, cityID: city)
    }
}
