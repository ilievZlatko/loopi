import LoopiCore

/// Leads to where the rider adds a place or changes one.
struct PlacePage: Hashable {
    enum Step: Hashable {
        /// Looking for its address. Without a kind the rider says later what it is.
        case search(SavedPlace.Kind?)
        /// Pointing at it on the map.
        case pick(SavedPlace.Kind?)
        case add(Place, as: SavedPlace.Kind?)
        case change(SavedPlace)
    }

    let step: Step
    let city: City
}
