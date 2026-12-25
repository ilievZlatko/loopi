import Foundation
import LoopiCore
import LoopiDesign
import SwiftUI

/// Loopi's map: only land, water, parks, roads and names, so that the stops,
/// the buses and the route stand out.
///
/// The drawing is in `design/map/style.json`, for every platform. What depends
/// on the rider starts with `@` there and is filled in here.
struct MapStyle: Equatable {
    var scheme: ColorScheme
    var language: Language
    /// How much larger than usual the rider's text is.
    var textScale: Double

    /// The style as MapLibre reads it.
    ///
    /// MapLibre holds on to tiles that failed for as long as their source has the
    /// same name. A new attempt gives it a new one, so everything is asked for again.
    func json(attempt: Int = 1) -> String {
        guard
            let file = Bundle.module.url(forResource: "style", withExtension: "json"),
            let data = try? Data(contentsOf: file),
            let drawing = try? JSONSerialization.jsonObject(with: data),
            let filled = try? JSONSerialization.data(withJSONObject: filling(drawing)),
            let json = String(data: filled, encoding: .utf8)
        else { preconditionFailure("The map style is missing or isn't JSON") }
        return json.replacing("\"openmaptiles\"", with: "\"openmaptiles-\(attempt)\"")
    }

    private func filling(_ part: Any) -> Any {
        switch part {
        case let object as [String: Any]: object.mapValues(filling)
        case let list as [Any]: list.map(filling)
        case let word as String where word.hasPrefix("@"): value(of: word)
        default: part
        }
    }

    private func value(of word: String) -> Any {
        switch word {
        case "@map.land": AuraColor.mapLand.hex(in: scheme)
        case "@map.park": AuraColor.mapPark.hex(in: scheme)
        case "@map.road": AuraColor.mapRoad.hex(in: scheme)
        case "@map.water": AuraColor.mapWater.hex(in: scheme)
        case "@text.ink": AuraColor.textInk.hex(in: scheme)
        case "@text.sub": AuraColor.textSub.hex(in: scheme)
        case "@textScale": textScale
        case "@name": ["coalesce"] + nameFields.map { ["get", $0] } as [Any]
        default: preconditionFailure("Nothing fills in \(word) in the map style")
        }
    }

    /// Where a place's name is, best first. OpenStreetMap has few Ukrainian
    /// names here, so the local one follows: riders read Cyrillic too.
    private var nameFields: [String] {
        switch language {
        case .bulgarian: ["name:bg", "name"]
        case .ukrainian: ["name:uk", "name"]
        case .german: ["name:de", "name_int", "name:latin", "name"]
        case .english: ["name_int", "name:latin", "name"]
        }
    }
}
