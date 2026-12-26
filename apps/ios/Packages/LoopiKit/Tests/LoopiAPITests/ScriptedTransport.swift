import Foundation
import HTTPTypes
import OpenAPIRuntime

/// Gives one answer after the other, and remembers who asked for what.
actor ScriptedTransport: ClientTransport {
    enum Answer {
        case ok(Data)
        case refused(Int, String)
        case offline
    }

    private(set) var operations: [String] = []
    private(set) var tokens: [String?] = []
    private var answers: [Answer]

    init(_ answers: [Answer]) {
        self.answers = answers
    }

    func send(
        _ request: HTTPRequest, body: HTTPBody?, baseURL: URL, operationID: String
    ) async throws -> (HTTPResponse, HTTPBody?) {
        operations.append(operationID)
        tokens.append(request.headerFields[.authorization])
        let json: HTTPFields = [.contentType: "application/json"]
        switch answers.removeFirst() {
        case .ok(let data):
            return (HTTPResponse(status: .ok, headerFields: json), HTTPBody(data))
        case .refused(let status, let code):
            let text = #"{"error":{"code":"\#(code)","message":""}}"#
            return (HTTPResponse(status: .init(code: status), headerFields: json), HTTPBody(text))
        case .offline:
            throw URLError(.notConnectedToInternet)
        }
    }
}
