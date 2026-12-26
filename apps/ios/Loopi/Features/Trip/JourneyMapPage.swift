import LoopiCore

/// Leads to one journey on a map of its own.
struct JourneyMapPage: Hashable {
    let journey: Journey
    let trip: Trip
    let city: City
}
