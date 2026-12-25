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
    }

    @Test func readsACityItDoesNotKnowYet() async throws {
        let text = try String(decoding: fixture("cities"), as: UTF8.self)
            .replacing("\"burgas\"", with: "\"ruse\"")
        let cities = try await client(StubTransport(body: Data(text.utf8))).cities()

        #expect(cities.last?.id == "ruse")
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

    private func client(_ transport: StubTransport) throws -> LoopiClient {
        LoopiClient(address: try #require(URL(string: "http://api.test")), transport: transport)
    }

    /// The samples every platform tests with, in `contracts/fixtures/api`.
    private func fixture(_ name: String) throws -> Data {
        var root = URL(filePath: #filePath)
        for _ in 1...7 { root.deleteLastPathComponent() }
        return try Data(contentsOf: root.appending(path: "contracts/fixtures/api/\(name).json"))
    }
}
