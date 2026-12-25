import Foundation

/// Whom the map comes from.
enum MapSource: CaseIterable {
    case openStreetMap, openMapTiles, openFreeMap

    var name: String {
        switch self {
        case .openStreetMap: "OpenStreetMap"
        case .openMapTiles: "OpenMapTiles"
        case .openFreeMap: "OpenFreeMap"
        }
    }

    var address: URL? {
        switch self {
        case .openStreetMap: URL(string: "https://www.openstreetmap.org/copyright")
        case .openMapTiles: URL(string: "https://www.openmaptiles.org/")
        case .openFreeMap: URL(string: "https://openfreemap.org")
        }
    }
}
