import Foundation
import LoopiCore
import OpenAPIRuntime
import OpenAPIURLSession

/// Loopi's API. The only way the apps talk to it: answers are LoopiCore's
/// models, and every failure is a `LoopiError`.
public struct LoopiClient: Sendable {
    private let client: Client

    /// The address of the API without `/v1`, such as `http://127.0.0.1:8080`.
    public init(address: URL) {
        let session = URLSessionConfiguration.default
        session.timeoutIntervalForRequest = 15
        self.init(
            address: address,
            transport: URLSessionTransport(
                configuration: .init(session: URLSession(configuration: session))
            )
        )
    }

    init(address: URL, transport: any ClientTransport) {
        client = Client(
            serverURL: address,
            configuration: Configuration(dateTranscoder: APIDateTranscoder()),
            transport: transport,
            middlewares: [RefusalMiddleware()]
        )
    }

    public func cities() async throws -> [City] {
        try await answer { try await client.listCities().ok.body.json.cities.map(City.init) }
    }

    /// What leaves the stops nearest to a point. Outside every city it throws
    /// an error that `isOutsideServiceArea`.
    public func departures(near point: Coordinate, in language: Language) async throws
        -> NearbyDepartures
    {
        try await answer {
            NearbyDepartures(
                try await client.findNearbyDepartures(
                    body: .json(
                        .init(
                            stops: 8, limit: 10, locale: language.rawValue, lat: point.latitude,
                            lon: point.longitude))
                ).ok.body.json)
        }
    }

    /// Turns the generated client's errors into ours. A cancelled task stays cancelled.
    private func answer<Value>(_ call: () async throws -> Value) async throws -> Value {
        do {
            return try await call()
        } catch {
            let cause = (error as? ClientError)?.underlyingError ?? error
            if cause is CancellationError || (cause as? URLError)?.code == .cancelled {
                throw CancellationError()
            }
            if let refusal = cause as? LoopiError { throw refusal }
            throw cause is URLError ? LoopiError.offline : LoopiError.unreadable
        }
    }
}
