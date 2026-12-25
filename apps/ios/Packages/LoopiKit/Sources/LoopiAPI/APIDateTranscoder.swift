import Foundation
import OpenAPIRuntime

/// Reads times with and without fractions of a second: the API writes
/// `2026-12-24T10:00:00.000Z`, and the generator's own reader takes only one kind.
struct APIDateTranscoder: DateTranscoder {
    private let plain = Date.ISO8601FormatStyle()
    private let fractional = Date.ISO8601FormatStyle(includingFractionalSeconds: true)

    func encode(_ date: Date) -> String {
        date.formatted(fractional)
    }

    func decode(_ text: String) throws -> Date {
        try (try? fractional.parse(text)) ?? plain.parse(text)
    }
}
