import LoopiCore

extension Place {
    init(_ dto: Components.Schemas.PlaceDto) {
        self.init(
            id: dto.id, name: dto.name, address: dto.address,
            location: Coordinate(latitude: dto.lat, longitude: dto.lon))
    }
}

extension Components.Schemas.PointDto {
    init(_ point: Coordinate) {
        self.init(lat: point.latitude, lon: point.longitude)
    }
}
