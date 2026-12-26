/// What the rider does on the map.
struct MapActions {
    /// A tap on a marker, or on none.
    let choose: (MapMarker?) -> Void
    /// The map stands still somewhere else.
    let move: (MapSight) -> Void
}
