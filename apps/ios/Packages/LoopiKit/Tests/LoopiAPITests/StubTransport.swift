import Foundation
import HTTPTypes
import OpenAPIRuntime

/// Answers every request the same way, without a network.
struct StubTransport: ClientTransport {
    var status = 200
    var contentType = "application/json"
    var body = Data()
    var error: (any Error)?

    func send(
        _ request: HTTPRequest, body: HTTPBody?, baseURL: URL, operationID: String
    ) async throws -> (HTTPResponse, HTTPBody?) {
        if let error { throw error }
        let response = HTTPResponse(
            status: .init(code: status), headerFields: [.contentType: contentType]
        )
        return (response, HTTPBody(self.body))
    }
}
