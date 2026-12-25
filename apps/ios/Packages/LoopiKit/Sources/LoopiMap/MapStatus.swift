/// How the map is doing, for the screen around it.
public enum MapStatus: Sendable {
    case loading
    case shown
    /// Some of it couldn't be loaded. It comes by itself when the phone is online
    /// again; after trouble at the map's server, set the status to `loading`.
    case incomplete
}
