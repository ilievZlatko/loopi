import LoopiCore

/// Leads to one journey, step by step.
struct JourneyPage: Hashable {
    let id: Journey.ID
    let trip: Trip
    let city: City
    /// What the page before knows. The rider sees it at once, also offline.
    let answer: Journeys
}
