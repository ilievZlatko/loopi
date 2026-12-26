import Foundation
import LoopiCore
import OpenAPIRuntime
import OpenAPIURLSession

extension Client {
    /// The generated client, set up for our API.
    /// - Parameter address: Without `/v1`.
    static func loopi(at address: URL, over transport: any ClientTransport) -> Client {
        Client(
            serverURL: address,
            configuration: Configuration(dateTranscoder: APIDateTranscoder()),
            transport: transport,
            middlewares: [RefusalMiddleware(), BearerMiddleware()]
        )
    }
}

extension ClientTransport where Self == URLSessionTransport {
    static func network() -> URLSessionTransport {
        let session = URLSessionConfiguration.default
        session.timeoutIntervalForRequest = 15
        return URLSessionTransport(
            configuration: .init(session: URLSession(configuration: session)))
    }
}

/// Turns the generated client's errors into ours. A cancelled task stays cancelled.
func answer<Value>(
    isolation: isolated (any Actor)? = #isolation, _ call: () async throws -> Value
) async throws -> Value {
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
