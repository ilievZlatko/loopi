import Foundation
import HTTPTypes
import LoopiCore
import OpenAPIRuntime
import Testing

@testable import LoopiAPI

struct AccountClientTests {
    private let vault = MemoryVault()

    @Test func logsInAndKeepsTheSession() async throws {
        let api = try ScriptedTransport([.ok(session(1))])
        let rider = try await client(api).logIn(email: "maria@example.com", password: "correct")

        #expect(rider.name == "Maria")
        #expect(rider.email == "maria@example.com")
        #expect(vault.read()?.refreshToken == "refresh-1")
        #expect(await api.tokens == [nil])
    }

    @Test func saysWhyItCannotLogIn() async throws {
        let api = try ScriptedTransport([.refused(401, "invalid_credentials")])
        await #expect {
            try await client(api).logIn(email: "maria@example.com", password: "wrong")
        } throws: {
            ($0 as? LoopiError)?.code == "invalid_credentials"
        }
        #expect(vault.read() == nil)
    }

    @Test func tellsTheAccountWhatChanged() async throws {
        vault.write(try kept(1))
        let api = try ScriptedTransport([.ok(fixture("saved"))])
        let items = try await client(api).changeSaved(SavedChanges())

        #expect(items.lines == ["varna:TASRUD_17"])
        #expect(items.stops == ["varna:1000"])
        #expect(items.places.first?.kind == .home)
        #expect(items.places.first?.cityID == "varna")
        #expect(await api.tokens == ["Bearer access-1"])
    }

    @Test func renewsASessionThatEnds() async throws {
        vault.write(try kept(1, endsIn: 5))
        let api = try ScriptedTransport([.ok(session(2)), .ok(fixture("saved"))])
        _ = try await client(api).changeSaved(SavedChanges())

        #expect(await api.operations == ["refreshSession", "changeSaved"])
        #expect(await api.tokens == [nil, "Bearer access-2"])
        #expect(vault.read()?.refreshToken == "refresh-2")
    }

    @Test func renewsOnceForTwoThatAsk() async throws {
        vault.write(try kept(1, endsIn: 5))
        let saved = try fixture("saved")
        let api = try ScriptedTransport([.ok(session(2)), .ok(saved), .ok(saved)])
        let client = client(api)
        async let one = client.changeSaved(SavedChanges())
        async let two = client.changeSaved(SavedChanges())
        _ = try await (one, two)

        #expect(await api.operations.filter { $0 == "refreshSession" }.count == 1)
    }

    @Test func triesAgainWhenTheAPISaysTheTokenIsOver() async throws {
        vault.write(try kept(1))
        let api = try ScriptedTransport([
            .refused(401, "unauthorized"), .ok(session(2)), .ok(fixture("saved")),
        ])
        _ = try await client(api).changeSaved(SavedChanges())

        #expect(await api.operations == ["changeSaved", "refreshSession", "changeSaved"])
    }

    @Test func forgetsASessionThatIsOver() async throws {
        vault.write(try kept(1, endsIn: 5))
        let api = try ScriptedTransport([.refused(401, "token_invalid")])
        await #expect {
            try await client(api).changeSaved(SavedChanges())
        } throws: {
            ($0 as? LoopiError)?.isSessionOver == true
        }
        #expect(vault.read() == nil)
    }

    @Test func keepsTheSessionWithoutAConnection() async throws {
        vault.write(try kept(1, endsIn: 5))
        let api = ScriptedTransport([.offline])
        await #expect(throws: LoopiError.offline) {
            try await client(api).changeSaved(SavedChanges())
        }
        #expect(vault.read()?.refreshToken == "refresh-1")
    }

    @Test func logsOutWithoutAConnection() async throws {
        vault.write(try kept(1))
        await client(ScriptedTransport([.offline])).logOut()
        #expect(vault.read() == nil)
    }

    @Test func staysInWhenTheAccountCannotBeDeleted() async throws {
        vault.write(try kept(1))
        await #expect(throws: LoopiError.offline) {
            try await client(ScriptedTransport([.offline])).delete()
        }
        #expect(vault.read() != nil)
    }

    // MARK: Samples

    private func client(_ api: ScriptedTransport) -> AccountClient {
        AccountClient(
            address: URL(string: "https://api.example.com")!, vault: vault, transport: api)
    }

    /// The recorded session with other tokens.
    private func session(_ number: Int) throws -> Data {
        let text = try String(decoding: fixture("session"), as: UTF8.self)
            .replacing("access-1", with: "access-\(number)")
            .replacing("refresh-1", with: "refresh-\(number)")
            // The answer was recorded some time ago.
            .replacing(/"access_token_expires_at": "[^"]*"/) { _ in
                "\"access_token_expires_at\": \"2126-01-01T00:00:00.000Z\""
            }
        return Data(text.utf8)
    }

    private func kept(_ number: Int, endsIn seconds: TimeInterval = 900) throws -> Session {
        Session(
            accessToken: "access-\(number)", accessEnds: .now.addingTimeInterval(seconds),
            refreshToken: "refresh-\(number)",
            rider: Rider(id: "1", email: "maria@example.com", name: "Maria", language: "en"))
    }
}
