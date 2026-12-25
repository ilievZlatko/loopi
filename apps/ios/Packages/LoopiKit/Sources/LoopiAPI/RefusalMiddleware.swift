import Foundation
import HTTPTypes
import LoopiCore
import OpenAPIRuntime

/// Turns every error answer into `LoopiError.refused` in one place, so a call
/// only has to read its good answer.
struct RefusalMiddleware: ClientMiddleware {
    private struct Refusal: Decodable {
        struct Detail: Decodable {
            let code: String
            let message: String
        }
        let error: Detail
    }

    func intercept(
        _ request: HTTPRequest,
        body: HTTPBody?,
        baseURL: URL,
        operationID: String,
        next: (HTTPRequest, HTTPBody?, URL) async throws -> (HTTPResponse, HTTPBody?)
    ) async throws -> (HTTPResponse, HTTPBody?) {
        let (response, answer) = try await next(request, body, baseURL)
        guard response.status.code >= 400 else { return (response, answer) }

        // A proxy in front of the API answers with a page of its own.
        var detail: Refusal.Detail?
        if let answer, let data = try? await Data(collecting: answer, upTo: 64 * 1024) {
            detail = try? JSONDecoder().decode(Refusal.self, from: data).error
        }
        throw LoopiError.refused(
            status: response.status.code,
            code: detail?.code ?? "unknown",
            message: detail?.message ?? ""
        )
    }
}
