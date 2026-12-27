import Foundation
import LoopiCore

extension Journeys {
    init(_ dto: Components.Schemas.JourneysDto, askedAt: Date) {
        self.init(
            all: dto.journeys.filter { !$0.legs.isEmpty }.map(Journey.init),
            isFromEndedTimetable: dto.timetableEstimated,
            askedAt: askedAt
        )
    }
}

extension Journey {
    init(_ dto: Components.Schemas.JourneyDto) {
        self.init(legs: dto.legs.map(JourneyLeg.init), isBest: dto.best)
    }
}

extension JourneyLeg {
    init(_ dto: Components.Schemas.LegDto) {
        let start = Coordinate(latitude: dto.from.lat, longitude: dto.from.lon)
        let end = Coordinate(latitude: dto.to.lat, longitude: dto.to.lon)
        // Without the streets, straight from stop to stop.
        let path =
            RoutePath(polyline: dto.geometry)
            ?? RoutePath([start] + dto.stops.map(\.location) + [end])
        guard let tripID = dto.tripId, let line = dto.line?.value1 else {
            self = .walk(
                JourneyWalk(
                    start: dto.departureTime, end: dto.arrivalTime, metres: dto.distanceMeters,
                    path: path))
            return
        }
        self = .ride(
            JourneyRide(
                tripID: tripID,
                lineID: line.id,
                line: line.name,
                mode: VehicleMode(named: dto.mode),
                destination: dto.headsign ?? dto.to.name ?? "",
                from: Stop(dto.from),
                to: Stop(dto.to),
                between: dto.stops.map(Stop.init),
                start: dto.departureTime,
                end: dto.arrivalTime,
                scheduledStart: dto.scheduledDepartureTime ?? dto.departureTime,
                scheduledEnd: dto.scheduledArrivalTime ?? dto.arrivalTime,
                certainty: dto.status.map(Certainty.init(named:)) ?? .scheduled,
                seenAt: dto.seenAt,
                vehicleID: dto.vehicleId,
                metres: dto.distanceMeters,
                path: path))
    }
}

extension Stop {
    init(_ dto: Components.Schemas.LegPlaceDto) {
        self.init(id: dto.stopId ?? "", name: dto.name ?? "", location: dto.location)
    }
}

extension Components.Schemas.LegPlaceDto {
    var location: Coordinate { Coordinate(latitude: lat, longitude: lon) }
}
