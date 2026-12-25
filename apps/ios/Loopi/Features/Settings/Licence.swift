import Foundation
import LoopiDesign

/// What others made and Loopi carries inside, with the licence that has to come along.
enum Licence: CaseIterable, Hashable {
    case manrope, nunito, phosphor, mapLibre, swiftOpenAPI

    var name: String {
        switch self {
        case .manrope: "Manrope"
        case .nunito: "Nunito"
        case .phosphor: "Phosphor Icons"
        case .mapLibre: "MapLibre Native"
        case .swiftOpenAPI: "Swift OpenAPI"
        }
    }

    var kind: String {
        switch self {
        case .manrope, .nunito: "SIL Open Font License 1.1"
        case .phosphor: "MIT"
        case .mapLibre: "BSD 2-Clause"
        case .swiftOpenAPI: "Apache 2.0"
        }
    }

    var text: String {
        switch self {
        case .manrope: DesignLicence.manrope.text
        case .nunito: DesignLicence.nunito.text
        case .phosphor: DesignLicence.phosphor.text
        case .mapLibre: Self.file("MapLibre")
        case .swiftOpenAPI: Self.file("Swift-OpenAPI")
        }
    }

    private static func file(_ name: String) -> String {
        guard
            let file = Bundle.main.url(forResource: name, withExtension: "txt"),
            let text = try? String(contentsOf: file, encoding: .utf8)
        else { preconditionFailure("\(name).txt is missing from the app") }
        return text
    }
}
