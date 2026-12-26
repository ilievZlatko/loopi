import Foundation
import LoopiCore

extension Line {
    init(_ dto: Components.Schemas.LineSummaryDto) {
        self.init(
            id: dto.id, name: dto.name, mode: VehicleMode(named: dto.mode), from: dto.from,
            to: dto.to, isLive: ["full", "positions"].contains(dto.live))
    }
}

extension LineDay {
    init(_ dto: Components.Schemas.LineDetailDto, askedAt: Date) {
        self.init(
            line: Line(dto.line),
            isFromEndedTimetable: dto.timetableEstimated,
            directions: dto.directions.map(LineDirection.init),
            askedAt: askedAt
        )
    }
}

extension LineDirection {
    init(_ dto: Components.Schemas.LineDirectionDto) {
        let stops = dto.stops.map(LineStop.init)
        self.init(
            id: Int(dto.id),
            destination: dto.to,
            stops: stops,
            // Without the streets, straight from stop to stop.
            route: dto.shape.flatMap(RoutePath.init(polyline:))
                ?? RoutePath(stops.map(\.stop.location)),
            runs: dto.trips > 0
        )
    }
}

extension LineStop {
    init(_ dto: Components.Schemas.LineStopDto) {
        self.init(
            stop: Stop(
                id: dto.id, name: dto.name,
                location: Coordinate(latitude: dto.lat, longitude: dto.lon)),
            first: dto.firstAt,
            last: dto.lastAt,
            next: dto.next.map {
                Time(
                    tripID: $0.tripId, time: $0.time, scheduledTime: $0.scheduledTime,
                    certainty: Certainty(named: $0.status))
            }
        )
    }
}

extension LineVehicles {
    init(_ dto: Components.Schemas.LineVehiclesDto) {
        self.init(
            places: dto.vehicles.map {
                Place(
                    id: $0.id, nextStopID: ($0.nextStop?.value1)?.id, vehicle: Vehicle($0))
            })
    }
}

extension StopDay {
    init(_ dto: Components.Schemas.StopDeparturesDto) {
        self.init(
            isFromEndedTimetable: dto.timetableEstimated,
            lines: dto.lines.map(Line.init),
            departures: dto.departures.map(Departure.init)
        )
    }
}
