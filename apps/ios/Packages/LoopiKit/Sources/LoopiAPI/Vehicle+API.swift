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
