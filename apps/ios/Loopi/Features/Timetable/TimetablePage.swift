import LoopiCore

/// Leads to the full timetable of a stop.
struct TimetablePage: Hashable {
    let stop: Stop
    /// Every id of its pole.
    let ids: [Stop.ID]
    let city: City
    /// The line to show first, if the rider came from one.
    var lineID: Line.ID?
    /// The day they looked at there. `nil` is today.
    var day: ServiceDay?
}
