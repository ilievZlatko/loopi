import Foundation
import LoopiCore
import SwiftUI
import Testing

@testable import LoopiMap

struct MapStyleTests {
    @Test(arguments: [ColorScheme.light, .dark], Language.allCases)
    func `fills in everything`(scheme: ColorScheme, language: Language) throws {
        let json = MapStyle(scheme: scheme, language: language, textScale: 1).json()
        #expect(!json.contains("\"@"))
        #expect(try layers(of: json).isEmpty == false)
    }

    @Test func `has the design's colours`() throws {
        func land(_ scheme: ColorScheme) throws -> String? {
            let json = MapStyle(scheme: scheme, language: .english, textScale: 1).json()
            let paint = try layers(of: json).first?["paint"] as? [String: Any]
            return paint?["background-color"] as? String
        }
        #expect(try land(.light) == "#F3EFF9")
        #expect(try land(.dark) == "#171230")
    }

    @Test func `reads names in the rider's letters`() {
        let bulgarian = MapStyle(scheme: .light, language: .bulgarian, textScale: 1).json()
        let english = MapStyle(scheme: .light, language: .english, textScale: 1).json()
        #expect(bulgarian.contains("name:bg") && !bulgarian.contains("latin"))
        #expect(english.contains("name_int"))
    }

    @Test func `grows its names with the phone's text`() throws {
        let json = MapStyle(scheme: .light, language: .english, textScale: 1.5).json()
        let names = try layers(of: json).compactMap { $0["layout"] as? [String: Any] }
            .compactMap { $0["text-size"] as? [Any] }
        #expect(!names.isEmpty)
        #expect(names.allSatisfy { $0[1] as? Double == 1.5 })
    }

    @Test func `asks for everything again in a new attempt`() throws {
        let json = MapStyle(scheme: .light, language: .english, textScale: 1).json(attempt: 2)
        let sources = try layers(of: json).compactMap { $0["source"] as? String }
        #expect(Set(sources) == ["openmaptiles-2"])
    }

    private func layers(of json: String) throws -> [[String: Any]] {
        let style = try JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any]
        return try #require(style?["layers"] as? [[String: Any]])
    }
}
