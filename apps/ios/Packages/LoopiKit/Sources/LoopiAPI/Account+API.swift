import Foundation
import LoopiCore

extension Session {
    init(_ dto: Components.Schemas.SessionDto) {
        self.init(
            accessToken: dto.accessToken, accessEnds: dto.accessTokenExpiresAt,
            refreshToken: dto.refreshToken, rider: Rider(dto.user))
    }
}

extension Rider {
    init(_ dto: Components.Schemas.UserDto) {
        self.init(id: dto.id, email: dto.email, name: dto.displayName, language: dto.locale)
    }
}

extension AccountItems {
    init(_ dto: Components.Schemas.SavedDto) {
        self.init(
            lines: dto.lines, stops: dto.stops, places: dto.places.compactMap(SavedPlace.init))
    }
}

extension SavedPlace {
    init?(_ dto: Components.Schemas.SavedPlaceDto) {
        guard let id = UUID(uuidString: dto.id) else { return nil }
        self.init(
            id: id, kind: Kind(rawValue: dto.kind) ?? .other, name: dto.name, address: dto.address,
            location: Coordinate(latitude: dto.lat, longitude: dto.lon), cityID: dto.city)
    }
}

extension Components.Schemas.ChangeSavedDto {
    init(_ changes: SavedChanges) {
        self.init(
            addLines: changes.addedLines, removeLines: changes.removedLines,
            addStops: changes.addedStops, removeStops: changes.removedStops,
            putPlaces: changes.putPlaces.map(Components.Schemas.PutSavedPlaceDto.init),
            removePlaces: changes.removedPlaces.map(\.uuidString))
    }
}

extension Components.Schemas.PutSavedPlaceDto {
    init(_ place: SavedPlace) {
        self.init(
            id: place.id.uuidString, kind: place.kind.rawValue, name: place.name,
            // The API takes no longer ones.
            address: String(place.address.prefix(200)), lat: place.location.latitude,
            lon: place.location.longitude)
    }
}
