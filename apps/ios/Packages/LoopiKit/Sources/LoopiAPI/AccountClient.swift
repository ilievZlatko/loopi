import Foundation
import LoopiCore
import OpenAPIRuntime

/// The part of Loopi's API that is about the rider's account. It keeps the
/// session and renews it. Once the session is over, every call throws an error
/// that `isSessionOver`.
public actor AccountClient {
    private let client: Client
    private let vault: any SessionVault
    private var session: Session?
    private var renewal: Task<Session, any Error>?

    /// Renewed this many seconds before it ends, so it doesn't end on the way.
    private static let margin: TimeInterval = 30

    /// - Parameter address: Of the API, without `/v1`.
    public init(address: URL, vault: any SessionVault) {
        self.init(address: address, vault: vault, transport: .network())
    }

    init(address: URL, vault: any SessionVault, transport: any ClientTransport) {
        client = .loopi(at: address, over: transport)
        self.vault = vault
        session = vault.read()
    }

    // MARK: Coming in

    public func join(email: String, password: String, name: String, language: Language)
        async throws -> Rider
    {
        let name = name.trimmingCharacters(in: .whitespacesAndNewlines)
        return try await start {
            try await client.register(
                body: .json(
                    .init(
                        email: email, password: password,
                        displayName: name.isEmpty ? nil : String(name.prefix(Rider.longestName)),
                        locale: language.rawValue))
            ).created.body.json
        }
    }

    public func logIn(email: String, password: String) async throws -> Rider {
        try await start {
            try await client.login(body: .json(.init(email: email, password: password)))
                .ok.body.json
        }
    }

    /// Sends a code for a new password. The answer is the same when nobody has
    /// an account with this email.
    public func sendCode(to email: String) async throws {
        try await answer {
            _ = try await client.forgotPassword(body: .json(.init(email: email))).accepted
        }
    }

    /// Sets a new password and logs in. Every other phone is logged out.
    public func setPassword(_ password: String, code: String, email: String) async throws -> Rider {
        try await start {
            try await client.resetPassword(
                body: .json(.init(email: email, code: code, password: password))
            ).ok.body.json
        }
    }

    // MARK: Being in

    /// As the API last told: a renewed session brings a name changed elsewhere.
    public var rider: Rider? { session?.rider }

    public func rename(to name: String) async throws -> Rider {
        try await update(.init(displayName: name))
    }

    /// The language of the emails the rider gets.
    public func speak(_ language: Language) async throws -> Rider {
        try await update(.init(locale: language.rawValue))
    }

    /// Tells the account what changed here, and answers with all it has.
    public func changeSaved(_ changes: SavedChanges) async throws -> AccountItems {
        AccountItems(
            try await asRider {
                try await client.changeSaved(body: .json(.init(changes))).ok.body.json
            })
    }

    // MARK: Leaving

    /// Works without a connection too: then only this phone knows.
    public func logOut() async {
        guard let token = session?.refreshToken else { return }
        keep(nil)
        try? await answer {
            _ = try await client.logout(body: .json(.init(refreshToken: token))).noContent
        }
    }

    /// Deletes the account for good.
    public func delete() async throws {
        try await asRider { _ = try await client.deleteMe().noContent }
        keep(nil)
    }

    // MARK: The session

    private func start(_ call: () async throws -> Components.Schemas.SessionDto) async throws
        -> Rider
    {
        let session = Session(try await answer(call))
        keep(session)
        return session.rider
    }

    private func update(_ change: Components.Schemas.UpdateMeDto) async throws -> Rider {
        let rider = Rider(
            try await asRider { try await client.updateMe(body: .json(change)).ok.body.json })
        if let session, session.rider.id == rider.id { keep(session.with(rider)) }
        return rider
    }

    private func keep(_ session: Session?) {
        self.session = session
        vault.write(session)
    }

    private func asRider<Value: Sendable>(_ call: () async throws -> Value) async throws -> Value {
        guard var session else { throw Self.over }
        if session.accessEnds.timeIntervalSinceNow < Self.margin {
            session = try await renewed(session)
        }
        do {
            return try await send(call, as: session)
        } catch let error as LoopiError where error.isSessionOver {
            // The phone's clock can be wrong. Else the account is gone, and the
            // renewal says so.
            session = try await renewed(session)
            return try await send(call, as: session)
        }
    }

    private func send<Value>(_ call: () async throws -> Value, as session: Session) async throws
        -> Value
    {
        try await BearerMiddleware.$token.withValue(session.accessToken) {
            try await answer(call)
        }
    }

    /// One at a time, and to the end even when nobody waits any more: the old
    /// refresh token is used up as soon as the API has seen it.
    private func renewed(_ old: Session) async throws -> Session {
        if let session, session.refreshToken != old.refreshToken { return session }
        if let renewal { return try await renewal.value }
        let task = Task { try await renew(old) }
        renewal = task
        defer { renewal = nil }
        return try await task.value
    }

    private func renew(_ old: Session) async throws -> Session {
        do {
            let new = Session(
                try await answer {
                    try await client.refreshSession(
                        body: .json(.init(refreshToken: old.refreshToken))
                    ).ok.body.json
                })
            // The rider can have logged out meanwhile.
            guard session?.refreshToken == old.refreshToken else { throw Self.over }
            keep(new)
            return new
        } catch let error as LoopiError where error.isSessionOver {
            if session?.refreshToken == old.refreshToken { keep(nil) }
            throw error
        }
    }

    private static let over = LoopiError.refused(
        status: 401, code: "unauthorized", message: "Not logged in.")
}
