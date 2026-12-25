import Foundation
import Testing

@testable import LoopiAPI

struct APIDateTranscoderTests {
    @Test(arguments: [
        "2026-12-24T10:00:00Z", "2026-12-24T10:00:00.000Z", "2026-12-24T12:00:00+02:00",
    ])
    func readsEveryWayTheAPIWritesATime(text: String) throws {
        #expect(try APIDateTranscoder().decode(text) == Date(timeIntervalSince1970: 1_798_106_400))
    }

    @Test func refusesWhatIsNotATime() {
        #expect(throws: (any Error).self) { try APIDateTranscoder().decode("tomorrow") }
    }
}
