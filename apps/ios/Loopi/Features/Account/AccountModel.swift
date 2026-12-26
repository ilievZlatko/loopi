import Foundation
import LoopiAPI
import LoopiCore
import LoopiStore
import Observation

/// The rider's account, if they have one, and what it keeps the same on all
/// their phones. Without one everything works, only on this phone.
@MainActor @Observable
final class AccountModel {
    /// `nil` when nobody is logged in.
    private(set) var rider: Rider?
    /// Why the account doesn't have the last changes yet.
    private(set) var syncError: LoopiError?

    /// Someone was logged in until the account said that it's over, for example
    /// after a new password on another phone.
    var hasToLogInAgain: Bool { rider == nil && saved.riderID != nil }

    /// Several changes in a row go together.
    private static let pause = Duration.seconds(1.5)
    private static let pauseAfterFailure = Duration.seconds(60)
    /// Within this nothing new comes from another phone, in seconds.
    private static let freshFor: TimeInterval = 60

    private let account: AccountClient
    private let client: LoopiClient
    private let saved: SavedStore
    private var waiting: Task<Void, Never>?
    private var isSyncing = false
    private var hasToSyncAgain = false
    private var heardAt = Date.distantPast
    /// Lines and stops that a city's timetable doesn't have any more.
    private var gone: Set<String> = []

    init(rider: Rider?, account: AccountClient, client: LoopiClient, saved: SavedStore) {
        self.rider = rider
        self.account = account
        self.client = client
        self.saved = saved
    }

    // MARK: Coming in

    func join(email: String, password: String, name: String) async throws {
        enter(
            try await account.join(
                email: email, password: password, name: name, language: .ofTheApp))
    }

    func logIn(email: String, password: String) async throws {
        enter(try await account.logIn(email: email, password: password))
    }

    func sendCode(to email: String) async throws {
        try await account.sendCode(to: email)
    }

    func setPassword(_ password: String, code: String, email: String) async throws {
        enter(try await account.setPassword(password, code: code, email: email))
    }

    private func enter(_ rider: Rider) {
        saved.link(to: rider.id)
        self.rider = rider
        heardAt = .distantPast
        syncError = nil
        syncSoon(after: .zero)
    }

    // MARK: Being in

    func rename(to name: String) async throws {
        rider = try await asRider { try await account.rename(to: name) }
    }

    // MARK: Leaving

    /// What is saved stays on the phone.
    func logOut() {
        leave()
        Task { [account] in await account.logOut() }
    }

    /// Takes what is saved off the phone too, once the account has all of it.
    func logOutAndRemoveItems() async throws {
        await sync()
        // Also when another round was under way, or the account is full.
        guard saved.changes?.isEmpty == true else { throw syncError ?? .offline }
        logOut()
        saved.change { $0 = SavedItems() }
    }

    func delete() async throws {
        try await asRider { try await account.delete() }
        leave()
    }

    private func leave() {
        waiting?.cancel()
        rider = nil
        syncError = nil
        saved.unlink()
    }

    private func asRider<Value: Sendable>(_ call: () async throws -> Value) async throws -> Value {
        do {
            return try await call()
        } catch let error as LoopiError where error.isSessionOver {
            rider = nil
            throw error
        }
    }

    // MARK: The same on every phone

    /// Call it when something was saved and when the rider comes back.
    func syncSoon(after pause: Duration = AccountModel.pause) {
        guard rider != nil else { return }
        waiting?.cancel()
        waiting = Task {
            try? await Task.sleep(for: pause)
            guard !Task.isCancelled else { return }
            // From here on nobody cancels it.
            waiting = nil
            await sync()
        }
    }

    private func sync() async {
        guard let rider else { return }
        guard !isSyncing else {
            hasToSyncAgain = true
            return
        }
        isSyncing = true
        defer {
            isSyncing = false
            if hasToSyncAgain {
                hasToSyncAgain = false
                syncSoon()
            }
        }
        do {
            // The first answer of an account, then what this phone adds, then
            // what the rider changed meanwhile.
            for _ in 1...3 {
                let changes = saved.changes
                if changes?.isEmpty == true, -heardAt.timeIntervalSinceNow < Self.freshFor { break }
                let sent = saved.items
                let answer = try await asRider {
                    try await account.changeSaved(changes ?? SavedChanges())
                }
                let known = await names(in: answer)
                // The rider can have logged out meanwhile.
                guard self.rider?.id == rider.id else { return }
                saved.take(answer, sent: sent, known: known)
                heardAt = .now
            }
            syncError = nil
            if let latest = await account.rider, latest.id == self.rider?.id { self.rider = latest }
            if rider.language != Language.ofTheApp.rawValue {
                self.rider = try await asRider { try await account.speak(.ofTheApp) }
            }
        } catch let error as LoopiError {
            guard self.rider != nil else { return }
            syncError = error
            // Asking the same again helps only when the API didn't say no.
            if error.isTemporary { syncSoon(after: Self.pauseAfterFailure) }
        } catch {
            // Cancelled: the next change or the next start does it.
        }
    }

    /// Asks the cities what the lines and stops are that another phone saved.
    private func names(in account: AccountItems) async -> KnownItems {
        var known = KnownItems()
        let unknown = saved.items.unknown(in: account)
        let lines = unknown.lines.filter { !gone.contains($0) }
        let stops = unknown.stops.filter { !gone.contains($0) }
        for city in Set(lines.map(City.id)) {
            guard let all = try? await client.lines(in: city, names: .ofTheApp) else { continue }
            known.add(all)
            gone.formUnion(Set(lines.filter { City.id(of: $0) == city }).subtracting(all.map(\.id)))
        }
        for city in Set(stops.map(City.id)) {
            guard let all = try? await client.stops(in: city, names: .ofTheApp) else { continue }
            known.add(all, of: city)
            gone.formUnion(Set(stops.filter { City.id(of: $0) == city }).subtracting(all.map(\.id)))
        }
        return known
    }
}
