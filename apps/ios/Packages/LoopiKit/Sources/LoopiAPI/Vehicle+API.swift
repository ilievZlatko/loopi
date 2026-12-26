import LoopiCore

extension NearbyVehicles {
    init(_ dto: Components.Schemas.NearbyVehiclesDto) {
        self.init(
            cityID: dto.city, isLive: dto.live, vehicles: dto.vehicles.compactMap(Vehicle.init))
    }
}

extension Vehicle {
    /// `nil` for one that isn't live: it's only where the timetable would put it.
    init?(_ dto: Components.Schemas.VehicleDto) {
        guard Certainty(named: dto.status) == .live, let seenAt = dto.seenAt else { return nil }
        self.init(
            id: dto.id,
            tripID: dto.tripId,
            lineID: dto.lineId,
            direction: Int(dto.direction),
            line: dto.line,
            mode: VehicleMode(named: dto.mode),
            destination: dto.to,
            location: Coordinate(latitude: dto.lat, longitude: dto.lon),
            seenAt: seenAt,
            next: (dto.nextStop?.value1).map {
                Call(stop: Stop($0), time: dto.nextAt, scheduledTime: dto.nextScheduledAt)
            }
        )
    }
}

extension VehicleRide {
    /// `nil` when the vehicle isn't live.
    init?(_ dto: Components.Schemas.VehicleDetailDto) {
        guard let vehicle = Vehicle(dto.vehicle) else { return nil }
        self.init(
            vehicle: vehicle,
            calls: dto.stops.map {
                Call(
                    stop: Stop(
                        id: $0.id, name: $0.name,
                        location: Coordinate(latitude: $0.lat, longitude: $0.lon)),
                    time: $0.time, scheduledTime: $0.scheduledTime,
                    certainty: Certainty(named: $0.status))
            })
    }
}
