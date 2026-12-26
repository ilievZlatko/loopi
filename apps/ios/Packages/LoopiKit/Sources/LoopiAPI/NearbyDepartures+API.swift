import LoopiCore

extension NearbyDepartures {
    init(_ dto: Components.Schemas.NearbyDeparturesDto) {
        self.init(
            cityID: dto.city,
            at: dto.at,
            isFromEndedTimetable: dto.timetableEstimated,
            stops: dto.stops.map(NearbyStop.init)
        )
    }
}

extension NearbyStop {
    init(_ dto: Components.Schemas.NearbyStopDto) {
        self.init(
            stop: Stop(dto.stop),
            metres: dto.distanceMeters,
            departures: dto.departures.map(Departure.init)
        )
    }
}

extension Stop {
    init(_ dto: Components.Schemas.StopDto) {
        self.init(
            id: dto.id, name: dto.name, location: Coordinate(latitude: dto.lat, longitude: dto.lon))
    }
}

extension Departure {
    init(_ dto: Components.Schemas.DepartureDto) {
        self.init(
            tripID: dto.tripId,
            lineID: dto.lineId,
            line: dto.line,
            mode: VehicleMode(named: dto.mode),
            destination: dto.to,
            time: dto.time,
            scheduledTime: dto.scheduledTime,
            certainty: Certainty(named: dto.status),
            seenAt: dto.seenAt,
            vehicleID: dto.vehicleId
        )
    }
}
