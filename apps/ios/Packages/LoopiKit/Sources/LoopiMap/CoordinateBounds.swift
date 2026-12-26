import LoopiCore

/// The smallest part of the map with all of some places in it.
struct CoordinateBounds: Equatable {
    /// Places that are closer together would fill the screen with one crossing, in
    /// degrees: about 300 metres each way.
    private static let smallest = 0.0027

    let southWest: Coordinate
    let northEast: Coordinate

    init?(around places: [Coordinate]) {
        let latitudes = places.map(\.latitude)
        let longitudes = places.map(\.longitude)
        guard let south = latitudes.min(), let north = latitudes.max(),
            let west = longitudes.min(), let east = longitudes.max()
        else { return nil }
        let higher = max(0, Self.smallest - (north - south)) / 2
        let wider = max(0, Self.smallest - (east - west)) / 2
        southWest = Coordinate(latitude: south - higher, longitude: west - wider)
        northEast = Coordinate(latitude: north + higher, longitude: east + wider)
    }
}

#if os(iOS)
    import MapLibre

    extension CoordinateBounds {
        var forMapLibre: MLNCoordinateBounds {
            MLNCoordinateBounds(sw: southWest.forMapLibre, ne: northEast.forMapLibre)
        }
    }
#endif
