import Foundation
import LoopiCore
import Testing

@testable import LoopiAPI

struct LoopiClientTests {
    @Test func readsTheCities() async throws {
        let cities = try await client(StubTransport(body: fixture("cities"))).cities()

        #expect(cities.map(\.id) == ["sofia", "plovdiv", "varna", "burgas"])
        #expect(cities[2].name(in: .german) == "Warna")
        #expect(cities[2].center == Coordinate(latitude: 43.2049, longitude: 27.9105))
        #expect(cities[2].timeZone == "Europe/Sofia")
        #expect(cities[2].contains(cities[2].center))
        #expect(!cities[2].contains(cities[0].center))
    }

    @Test func readsACityItDoesNotKnowYet() async throws {
        let text = try String(decoding: fixture("cities"), as: UTF8.self)
            .replacing("\"burgas\"", with: "\"ruse\"")
        let cities = try await client(StubTransport(body: Data(text.utf8))).cities()

        #expect(cities.last?.id == "ruse")
    }

    @Test func readsWhatLeavesNearby() async throws {
        let transport = try StubTransport(body: fixture("nearby-departures"))
        let answer = try await client(transport).departures(near: somewhere, in: .english)

        #expect(answer.cityID == "sofia")
        #expect(answer.stops.map(\.metres) == [104, 162])
        let tram = try #require(answer.stops.first?.departures.first)
        #expect(tram.line == "18")
        #expect(tram.mode == .tram)
        #expect(tram.destination == "Pl. Zhurnalist")
        #expect(tram.certainty == .live)
        #expect(tram.time.timeIntervalSince(tram.scheduledTime) == 22)
        #expect(tram.seenAt != nil)
        #expect(answer.stops[0].departures[1].certainty == .scheduled)
    }

    @Test func readsTheNoticesOfACity() async throws {
        let answer = try await client(StubTransport(body: fixture("alerts")))
            .alerts(in: "sofia", language: .english)

        #expect(answer.isAvailable)
        #expect(answer.alerts.map(\.effect) == [.stopMoved, .stopMoved, .detour])
        let moved = try #require(answer.alerts.first)
        #expect(moved.lines.map(\.name) == ["72", "75", "213"])
        #expect(moved.text.contains("110 metres forward"))
        #expect(moved.language == "en")
        #expect(moved.start == Date(timeIntervalSince1970: 1_796_688_000))
        #expect(moved.address?.host() == "sofiatraffic.bg")
    }

    @Test func readsANoticeOfAKindItDoesNotKnow() async throws {
        let text = try String(decoding: fixture("alerts"), as: UTF8.self)
            .replacing("\"stop_moved\"", with: "\"lift_broken\"")
            .replacing("https://sofiatraffic.bg/en", with: "tel:112")
        let answer = try await client(StubTransport(body: Data(text.utf8)))
            .alerts(in: "sofia", language: .english)

        #expect(answer.alerts.first?.effect == .other)
        #expect(answer.alerts.first?.address == nil)
    }

    @Test func readsACityWithoutNotices() async throws {
        let body = Data(#"{"city":"varna","available":false,"alerts":[]}"#.utf8)
        let answer = try await client(StubTransport(body: body))
            .alerts(in: "varna", language: .bulgarian)

        #expect(!answer.isAvailable)
        #expect(answer.alerts.isEmpty)
    }

    @Test func readsTheStopsOfACity() async throws {
        let stops = try await client(StubTransport(body: fixture("stops")))
            .stops(in: "sofia", names: .english)

        #expect(stops.map(\.id) == ["sofia:A0002", "sofia:TM1308", "sofia:TM2335"])
        #expect(stops[1].name == "Sveta Nedelya Sq")
        #expect(stops[1].location == Coordinate(latitude: 42.6970634, longitude: 23.3209705))
    }

    @Test func readsWhatLeavesAStop() async throws {
        let answer = try await client(StubTransport(body: fixture("next-departures")))
            .departures(from: "sofia:TM1308", in: .english)

        #expect(answer.departures.map(\.line).prefix(2) == ["18", "27"])
        #expect(answer.departures.first?.certainty == .live)
        #expect(!answer.isFromEndedTimetable)
    }

    @Test func readsTheVehiclesAround() async throws {
        let answer = try await client(StubTransport(body: fixture("nearby-vehicles")))
            .vehicles(in: MapArea(center: somewhere, radius: 1500), names: .english)

        #expect(answer.cityID == "sofia")
        #expect(answer.isLive)
        #expect(answer.vehicles.map(\.line) == ["27", "22", "280"])
        let tram = try #require(answer.vehicles.first)
        #expect(tram.mode == .tram)
        #expect(tram.destination == "Kv. Manastirski Livadi - Zapad")
        #expect(tram.next?.stop.name == "Bul. Vitosha")
        #expect(tram.minutesLate == 1)
        #expect(answer.vehicles.last?.next == nil)
    }

    @Test func leavesOutAVehicleThatIsNotLive() async throws {
        let text = try String(decoding: fixture("nearby-vehicles"), as: UTF8.self)
            .replacing(
                "\"status\": \"live\"", with: "\"status\": \"scheduled\"", maxReplacements: 1)
        let answer = try await client(StubTransport(body: Data(text.utf8)))
            .vehicles(in: MapArea(center: somewhere, radius: 1500), names: .english)

        #expect(answer.vehicles.map(\.line) == ["22", "280"])
    }

    @Test func readsOneVehicle() async throws {
        let vehicle = try await client(StubTransport(body: fixture("vehicle")))
            .vehicle("sofia:TM2341", in: .english)

        #expect(vehicle.id == "sofia:TM2341")
        #expect(vehicle.line == "27")
    }

    @Test func readsTheStopsAheadOfAVehicle() async throws {
        let ride = try await client(StubTransport(body: fixture("vehicle")))
            .ride(of: "sofia:TM2341", in: .english)

        #expect(ride.vehicle.direction == 0)
        #expect(ride.calls.map(\.stop.name).prefix(2) == ["Bul. Vitosha", "Pl. Makedonia"])
        #expect(ride.calls.first?.certainty == .live)
    }

    @Test func readsTheLinesOfACity() async throws {
        let lines = try await client(StubTransport(body: fixture("lines")))
            .lines(in: "sofia", names: .english)

        #expect(lines.first?.name == "1")
        #expect(lines.first?.from == "Zh.k. Zapaden park")
        #expect(lines.first?.isLive == true)
        #expect(lines.last { $0.mode == .metro }?.isLive == false)
    }

    @Test func readsALineToday() async throws {
        let line = try await client(StubTransport(body: fixture("line")))
            .line("sofia:TM27", in: .english)

        #expect(line.directions.map(\.destination) == ["Zh.k. Ivan Vazov", "Zh.k. Zapaden park"])
        let way = try #require(line.direction(0))
        #expect(way.runs)
        #expect(way.stops.count == 16)
        #expect(way.stops[0].next.count == 2)
        #expect(way.stops[0].first != nil)
        // The streets end near the last stop, five kilometres on.
        let end = try #require(way.route.points.last)
        #expect(end.metres(to: way.stops[15].stop.location) < 60)
        #expect((4000...8000).contains(way.route.length))
    }

    @Test func drawsALineWithoutItsStreetsFromStopToStop() async throws {
        let text = try String(decoding: fixture("line"), as: UTF8.self)
            .replacing(#/"shape": "[^\n]*",/#, with: "\"shape\": null,")
        let line = try await client(StubTransport(body: Data(text.utf8)))
            .line("sofia:TM27", in: .english)

        #expect(line.direction(0)?.route.points.count == 16)
    }

    @Test func readsWhereALinesVehiclesAre() async throws {
        let vehicles = try await client(StubTransport(body: fixture("line-vehicles")))
            .vehicles(of: "sofia:TM27", direction: 0, in: .english)

        #expect(vehicles.places.map(\.nextStopID) == ["sofia:TM0011"])
        #expect(vehicles.live.map(\.line) == ["1"])
    }

    @Test func readsTheTimetableOfAStop() async throws {
        let zone = try #require(TimeZone(identifier: "Europe/Sofia"))
        let table = try await client(StubTransport(body: fixture("stop-departures")))
            .timetable(of: "sofia:TM1165", on: ServiceDay(of: .now, in: zone), in: .english)

        #expect(table.lines.map(\.name) == ["1", "8", "10"])
        #expect(table.departures.map(\.line) == ["10", "10", "1", "8", "1", "1", "10"])
    }

    @Test func knowsWhenAVehicleIsGone() async throws {
        let body = #"{ "error": { "code": "vehicle_not_found", "message": "No news." } }"#
        let client = try client(StubTransport(status: 404, body: Data(body.utf8)))
        let error = await #expect(throws: LoopiError.self) {
            try await client.vehicle("sofia:TM2341", in: .english)
        }
        #expect(error?.isNoVehicle == true)
    }

    @Test func knowsWhenAPointIsOutsideEveryCity() async throws {
        let body = #"{ "error": { "code": "outside_service_area", "message": "Outside." } }"#
        let client = try client(StubTransport(status: 422, body: Data(body.utf8)))
        let error = await #expect(throws: LoopiError.self) {
            try await client.departures(near: somewhere, in: .german)
        }
        #expect(error?.isOutsideServiceArea == true)
        #expect(error?.isNotWithinOneCity == true)
        #expect(!LoopiError.offline.isOutsideServiceArea)
        let refused = { LoopiError.refused(status: 422, code: $0, message: "") }
        #expect(refused("different_cities").isNotWithinOneCity)
        #expect(!refused("validation_failed").isNotWithinOneCity)
    }

    @Test func readsPlaces() async throws {
        let places = try await client(StubTransport(body: fixture("places")))
            .places(matching: "Sea Gard", in: "varna", near: somewhere, names: .english)
        let garden = try #require(places.first)
        #expect(garden.name == "Sea Garden")
        #expect(garden.address.isEmpty)
        #expect(garden.location == Coordinate(latitude: 43.2072646, longitude: 27.9294773))
    }

    @Test func readsJourneys() async throws {
        let answer = try await client(StubTransport(body: fixture("journeys")))
            .journeys(from: somewhere, to: somewhere, names: .english)
        #expect(!answer.isFromEndedTimetable)
        let best = try #require(answer.all.first)
        #expect(best.isBest)
        #expect(best.minutes == 13)
        #expect(best.walkMetres == 371)
        #expect(best.end == Date(timeIntervalSince1970: 1_798_301_602))
        #expect(best.legs.map { $0.ride != nil } == [false, true, false])
        let ride = try #require(best.rides.first)
        #expect(ride.line == "148")
        #expect(ride.from.name == "Katedralata")
        #expect(ride.between.map(\.name) == ["Trakia", "Patriarh Evtimiy"])
        #expect(ride.certainty == .scheduled)
        #expect(ride.path.points.count > 50)
    }

    @Test func saysWhenThereIsNoWay() async throws {
        let none = Data(#"{ "journeys": [], "timetable_estimated": false }"#.utf8)
        let answer = try await client(StubTransport(body: none))
            .journeys(
                from: somewhere, to: somewhere, at: .arrive(.now), names: .bulgarian)
        #expect(answer.all.isEmpty)
    }

    @Test func namesAPointOfTheMap() async throws {
        let body = #"{"id":"1","name":"Sea Garden","address":"","lat":43.2,"lon":27.9}"#
        let place = try await client(StubTransport(body: Data(body.utf8)))
            .place(at: somewhere, names: .english)
        #expect(place?.name == "Sea Garden")

        let nothing = Data(#"{ "error": { "code": "place_not_found", "message": "" } }"#.utf8)
        #expect(
            try await client(StubTransport(status: 404, body: nothing))
                .place(at: somewhere, names: .english) == nil)
    }

    @Test func asksEveryIdOfAPole() async throws {
        let answer = StubTransport(body: try fixture("next-departures"))
        let one = try await client(answer).departures(from: ["sofia:A1"], in: .english)
        let both = try await client(answer).departures(
            from: ["sofia:A1", "sofia:TB1"], in: .english)
        #expect(both.departures.count == 2 * one.departures.count)

        let gone = Data(#"{ "error": { "code": "stop_not_found", "message": "" } }"#.utf8)
        let error = await #expect(throws: LoopiError.self) {
            try await client(StubTransport(status: 404, body: gone))
                .departures(from: ["sofia:A1", "sofia:TB1"], in: .english)
        }
        #expect(error?.isNotInTimetable == true)
    }

    @Test func givesTheCodeOfARefusal() async {
        let body = #"{ "error": { "code": "timetable_unavailable", "message": "Try later." } }"#
        await #expect(
            throws: LoopiError.refused(
                status: 503, code: "timetable_unavailable", message: "Try later."
            )
        ) {
            try await client(StubTransport(status: 503, body: Data(body.utf8))).cities()
        }
    }

    @Test func survivesAProxysOwnErrorPage() async {
        let page = StubTransport(
            status: 502, contentType: "text/html", body: Data("<h1>Bad gateway</h1>".utf8)
        )
        await #expect(throws: LoopiError.refused(status: 502, code: "unknown", message: "")) {
            try await client(page).cities()
        }
    }

    @Test(arguments: [URLError.Code.notConnectedToInternet, .timedOut, .cannotConnectToHost])
    func isOfflineWithoutAConnection(code: URLError.Code) async {
        await #expect(throws: LoopiError.offline) {
            try await client(StubTransport(error: URLError(code))).cities()
        }
    }

    @Test func staysCancelled() async {
        await #expect(throws: CancellationError.self) {
            try await client(StubTransport(error: URLError(.cancelled))).cities()
        }
    }

    @Test(arguments: [("application/json", "{}"), ("text/html", "<p>Sign in to the Wi-Fi</p>")])
    func saysWhenItCannotReadTheAnswer(contentType: String, body: String) async {
        let answer = StubTransport(contentType: contentType, body: Data(body.utf8))
        await #expect(throws: LoopiError.unreadable) { try await client(answer).cities() }
    }

    private let somewhere = Coordinate(latitude: 42.6977, longitude: 23.3219)

    private func client(_ transport: StubTransport) throws -> LoopiClient {
        LoopiClient(address: try #require(URL(string: "http://api.test")), transport: transport)
    }
}
