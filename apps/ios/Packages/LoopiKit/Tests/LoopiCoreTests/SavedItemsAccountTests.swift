import Foundation
import LoopiCore
import Testing

/// A phone and an account, and how they become the same.
struct SavedItemsAccountTests {
    private let spot = Coordinate(latitude: 43.2, longitude: 27.9)
    private let elsewhere = Coordinate(latitude: 43.25, longitude: 27.95)

    // MARK: What to tell the account

    @Test func tellsWhatTheRiderAddedAndRemoved() {
        let home = place(.home)
        let phone = items(lines: ["varna:17"], stops: [["varna:1", "varna:2"]], places: [home])
        let last = AccountItems(lines: ["varna:9"], stops: ["varna:5"])

        var changes = SavedChanges()
        changes.addedLines = ["varna:17"]
        changes.removedLines = ["varna:9"]
        changes.addedStops = ["varna:1"]
        changes.removedStops = ["varna:5"]
        changes.putPlaces = [home]
        #expect(phone.changes(since: last) == changes)
    }

    @Test func knowsAPoleUnderAnotherOfItsIDs() {
        let phone = items(stops: [["varna:1", "varna:2"]])
        #expect(phone.changes(since: AccountItems(stops: ["varna:2"])).isEmpty)
    }

    @Test func tellsAChangedPlaceAndARemovedOne() {
        let gym = place(.gym)
        let ana = place(.other, "Ana")
        let moved = SavedPlace(
            id: ana.id, kind: .other, name: "Ana", address: "", location: elsewhere,
            cityID: "varna")
        let changes = items(places: [moved]).changes(since: AccountItems(places: [gym, ana]))

        #expect(changes.putPlaces == [moved])
        #expect(changes.removedPlaces == [gym.id])
    }

    // MARK: What to take over

    @Test func takesOverWhatAnotherPhoneDid() {
        let sent = items(lines: ["varna:1", "varna:2"], stops: [["varna:7"]])
        var phone = sent
        let account = AccountItems(lines: ["varna:2", "varna:3"], stops: ["varna:8"])
        let last = phone.take(
            account, sent: sent, known: known(lines: ["varna:3"], stop: "varna:8"))

        #expect(phone.lines.map(\.id) == ["varna:2", "varna:3"])
        #expect(phone.stops.map(\.id) == ["varna:8"])
        #expect(last == account)
        #expect(phone.changes(since: last).isEmpty)
    }

    @Test func keepsWhatTheRiderDidWhileItAsked() {
        let gym = place(.gym)
        let sent = items(lines: ["varna:1", "varna:2"], stops: [["varna:7"]], places: [gym])
        var phone = sent
        phone.toggle(line("varna:1"))
        phone.toggle(line("varna:3"))
        phone.toggle(stop("varna:7"), ids: ["varna:7"])
        phone.remove(gym.id)
        let home = place(.home)
        phone.put(home)

        let account = AccountItems(
            lines: ["varna:1", "varna:2"], stops: ["varna:7"], places: [gym])
        let last = phone.take(account, sent: sent, known: KnownItems())

        #expect(phone.lines.map(\.id) == ["varna:2", "varna:3"])
        #expect(phone.stops.isEmpty)
        #expect(phone.places == [home])
        let next = phone.changes(since: last)
        #expect(next.addedLines == ["varna:3"])
        #expect(next.removedLines == ["varna:1"])
        #expect(next.removedStops == ["varna:7"])
        #expect(next.putPlaces == [home])
        #expect(next.removedPlaces == [gym.id])
    }

    @Test func leavesALineNobodyKnowsInTheAccount() {
        var phone = SavedItems()
        let account = AccountItems(lines: ["varna:gone"], stops: ["varna:gone"])
        let last = phone.take(account, sent: phone, known: KnownItems())

        #expect(phone == SavedItems())
        #expect(phone.changes(since: last).isEmpty)
        #expect(phone.unknown(in: account).lines == ["varna:gone"])
    }

    @Test func showsAPoleOnceThatTheAccountHasTwice() {
        var phone = items(stops: [["varna:1", "varna:2"]])
        let account = AccountItems(stops: ["varna:1", "varna:2"])
        let last = phone.take(account, sent: phone, known: KnownItems())

        #expect(phone.stops.count == 1)
        phone.toggle(stop("varna:1"), ids: ["varna:1", "varna:2"])
        #expect(phone.changes(since: last).removedStops == ["varna:1", "varna:2"])
    }

    // MARK: The first time

    @Test func losesNothingTheFirstTime() {
        let myHome = place(.home, "Home", address: "ul. Pirin 3")
        let work = place(.work)
        var phone = items(lines: ["varna:1"], places: [myHome, work])
        let theirHome = place(.home, at: elsewhere)
        let account = AccountItems(lines: ["varna:2"], places: [theirHome])

        phone.makeRoom(for: account)
        let last = phone.take(account, sent: SavedItems(), known: known(lines: ["varna:2"]))

        #expect(phone.lines.map(\.id) == ["varna:2", "varna:1"])
        #expect(phone.onlyPlace(.home) == theirHome)
        #expect(phone.onlyPlace(.work) == work)
        #expect(phone.places.contains { $0.id == myHome.id && $0.name == "ul. Pirin 3" })
        let changes = phone.changes(since: last)
        #expect(changes.addedLines == ["varna:1"])
        #expect(changes.putPlaces.count == 2)
        #expect(changes.removedPlaces.isEmpty)
    }

    @Test func hasTheSameHomeOnce() {
        let near = Coordinate(latitude: 43.2003, longitude: 27.9)
        var phone = items(places: [place(.home), place(.other, "Ana"), place(.other, "Ivo")])
        let account = AccountItems(places: [
            place(.home, at: near), place(.other, "Ana", at: near),
        ])
        phone.makeRoom(for: account)
        _ = phone.take(account, sent: SavedItems(), known: KnownItems())

        #expect(phone.places.map(\.name) == ["home", "Ana", "Ivo"])
    }

    @Test func bringsAnOldHomeOnlyOnce() {
        let first = place(.home, "Home", address: "ul. Pirin 3")
        let second = place(.home, "Home", address: "ul. Pirin 3")
        var account = AccountItems(places: [place(.home, at: elsewhere)])
        var phone = items(places: [first])
        phone.makeRoom(for: account)
        account.places += phone.places

        var otherPhone = items(places: [second])
        otherPhone.makeRoom(for: account)
        #expect(otherPhone.places.isEmpty)
    }

    // MARK: Samples

    private func items(
        lines: [Line.ID] = [], stops: [[Stop.ID]] = [], places: [SavedPlace] = []
    ) -> SavedItems {
        var items = SavedItems()
        for id in lines { items.toggle(line(id)) }
        for ids in stops { items.toggle(stop(ids[0]), ids: ids) }
        for place in places { items.put(place) }
        return items
    }

    private func known(lines: [Line.ID] = [], stop id: Stop.ID? = nil) -> KnownItems {
        var known = KnownItems()
        known.add(lines.map(line))
        if let id { known.add([stop(id)], of: "varna") }
        return known
    }

    private func line(_ id: Line.ID) -> Line {
        Line(id: id, name: id, mode: .bus, from: "A", to: "B", isLive: false)
    }

    private func stop(_ id: Stop.ID) -> Stop { Stop(id: id, name: id, location: spot) }

    private func place(
        _ kind: SavedPlace.Kind, _ name: String? = nil, address: String = "",
        at location: Coordinate? = nil
    ) -> SavedPlace {
        SavedPlace(
            kind: kind, name: name ?? kind.rawValue, address: address, location: location ?? spot,
            cityID: "varna")
    }
}
