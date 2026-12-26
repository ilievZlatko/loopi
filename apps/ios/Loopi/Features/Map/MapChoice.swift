import LoopiCore

/// What the rider looks at on the map.
enum MapChoice: Hashable {
    /// A vehicle to follow.
    struct Ride: Hashable {
        let vehicleID: Vehicle.ID
        let lineID: Line.ID
        /// The number on its front.
        let line: String
        let destination: String
        /// Every id of the stop the rider wants to get on at, if they chose one.
        let pole: [Stop.ID]
    }

    /// A line, one way.
    struct Way: Hashable {
        let line: Line
        let direction: LineDirection.ID
        let destination: String
    }

    case stop(Stop.ID)
    case vehicle(Ride)
    case line(Way)

    /// The line whose way the map shows.
    var lineID: Line.ID? {
        switch self {
        case .stop: nil
        case .vehicle(let ride): ride.lineID
        case .line(let way): way.line.id
        }
    }
}

extension MapChoice.Ride {
    init(_ vehicle: Vehicle) {
        self.init(
            vehicleID: vehicle.id, lineID: vehicle.lineID, line: vehicle.line,
            destination: vehicle.destination, pole: [])
    }

    /// `nil` when the time isn't live: nobody knows where that vehicle is.
    init?(_ departure: Departure, from pole: [Stop.ID]) {
        guard departure.certainty == .live, let id = departure.vehicleID else { return nil }
        self.init(
            vehicleID: id, lineID: departure.lineID, line: departure.line,
            destination: departure.destination, pole: pole)
    }
}
