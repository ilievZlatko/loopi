import Foundation
import LoopiCore
import OpenAPIRuntime

/// Loopi's API. The only way the apps talk to it: answers are LoopiCore's
/// models, and every failure is a `LoopiError`.
public struct LoopiClient: Sendable {
    private let client: Client

    /// The address of the API without `/v1`, such as `http://127.0.0.1:8080`.
    public init(address: URL) {
        self.init(address: address, transport: .network())
    }

    init(address: URL, transport: any ClientTransport) {
        client = .loopi(at: address, over: transport)
    }

    public func cities() async throws -> [City] {
        try await answer { try await client.listCities().ok.body.json.cities.map(City.init) }
    }

    /// What leaves the stops nearest to a point. Outside every city it throws
    /// an error that `isOutsideServiceArea`.
    public func departures(near point: Coordinate, in language: Language) async throws
        -> NearbyDepartures
    {
        try await answer {
            NearbyDepartures(
                try await client.findNearbyDepartures(
                    body: .json(
                        .init(
                            stops: 8, limit: 10, locale: language.rawValue, lat: point.latitude,
                            lon: point.longitude))
                ).ok.body.json)
        }
    }

    /// Every stop of a city.
    public func stops(in city: City.ID, names language: Language) async throws -> [Stop] {
        try await answer {
            try await client.listStops(query: .init(city: city, locale: language.rawValue))
                .ok.body.json.stops.map(Stop.init)
        }
    }

    /// What leaves a stop next.
    public func departures(from stop: Stop.ID, in language: Language) async throws
        -> StopDepartures
    {
        try await answer {
            StopDepartures(
                try await client.listNextDepartures(
                    path: .init(id: stop), query: .init(locale: language.rawValue, limit: 10)
                ).ok.body.json)
        }
    }

    /// The live vehicles in a part of the map. Outside every city it throws an
    /// error that `isOutsideServiceArea`.
    public func vehicles(in area: MapArea, names language: Language) async throws
        -> NearbyVehicles
    {
        try await answer {
            NearbyVehicles(
                try await client.findNearbyVehicles(
                    body: .json(
                        .init(
                            // Whole metres: the API refuses anything else.
                            radiusMeters: min(max(area.radius.rounded(.up), 100), Self.widestArea),
                            locale: language.rawValue, lat: area.center.latitude,
                            lon: area.center.longitude))
                ).ok.body.json)
        }
    }

    /// The largest radius `vehicles(in:names:)` can look in, in metres.
    public static let widestArea = 5000.0

    /// One live vehicle, wherever it is now. Once it isn't live any more it
    /// throws an error that `isNoVehicle`.
    public func vehicle(_ id: Vehicle.ID, in language: Language) async throws -> Vehicle {
        try await ride(of: id, in: language).vehicle
    }

    /// The same with the stops ahead of it, for following it.
    public func ride(of id: Vehicle.ID, in language: Language) async throws -> VehicleRide {
        try await answer {
            let answer = try await client.getVehicle(
                path: .init(id: id), query: .init(locale: language.rawValue)
            ).ok.body.json
            guard let ride = VehicleRide(answer) else { throw LoopiError.unreadable }
            return ride
        }
    }

    /// A city's lines, in number order.
    public func lines(in city: City.ID, names language: Language) async throws -> [Line] {
        try await answer {
            try await client.listLines(query: .init(city: city, locale: language.rawValue))
                .ok.body.json.lines.map(Line.init)
        }
    }

    /// A line on a day, or today with the next times at each stop.
    public func line(_ id: Line.ID, on day: ServiceDay? = nil, in language: Language) async throws
        -> LineDay
    {
        try await answer {
            let askedAt = Date.now
            return LineDay(
                try await client.getLine(
                    path: .init(id: id), query: .init(date: day?.text, locale: language.rawValue)
                ).ok.body.json, askedAt: askedAt)
        }
    }

    /// Where a line's vehicles are now, one way.
    public func vehicles(
        of line: Line.ID, direction: LineDirection.ID, in language: Language
    ) async throws -> LineVehicles {
        try await answer {
            LineVehicles(
                try await client.getLineVehicles(
                    path: .init(id: line),
                    query: .init(direction: Double(direction), locale: language.rawValue)
                ).ok.body.json)
        }
    }

    /// Everything that leaves a stop on a day.
    public func timetable(of stop: Stop.ID, on day: ServiceDay, in language: Language)
        async throws -> StopDay
    {
        try await answer {
            StopDay(
                try await client.listStopDepartures(
                    path: .init(id: stop), query: .init(date: day.text, locale: language.rawValue)
                ).ok.body.json)
        }
    }

    /// A city's notices about changes to its lines.
    public func alerts(in city: City.ID, language: Language) async throws -> CityAlerts {
        try await answer {
            let askedAt = Date.now
            return CityAlerts(
                try await client.listAlerts(query: .init(city: city, locale: language.rawValue))
                    .ok.body.json, askedAt: askedAt)
        }
    }

    /// Addresses and places in a city, by what the rider types.
    /// - Parameter position: Places near it come first.
    public func places(
        matching words: String, in city: City.ID, near position: Coordinate?,
        names language: Language
    ) async throws -> [Place] {
        try await answer {
            try await client.searchPlaces(
                body: .json(
                    .init(
                        q: words, city: city,
                        near: position.map { .init(value1: .init($0)) },
                        locale: language.rawValue))
            ).ok.body.json.places.map(Place.init)
        }
    }

    /// What stands at a point of the map: a name, or a street and number. `nil`
    /// when the map knows nothing there.
    public func place(at point: Coordinate, names language: Language) async throws -> Place? {
        do {
            return try await answer {
                Place(
                    try await client.reversePlace(
                        body: .json(
                            .init(
                                lat: point.latitude, lon: point.longitude,
                                locale: language.rawValue))
                    ).ok.body.json)
            }
        } catch let error as LoopiError where error.code == "place_not_found" {
            return nil
        }
    }

    /// The ways from one point to another in the same city.
    public func journeys(
        from start: Coordinate, to end: Coordinate, at time: Trip.Time = .now,
        names language: Language
    ) async throws -> Journeys {
        try await answer {
            let askedAt = Date.now
            var question = Components.Schemas.PlanJourneysDto(
                from: .init(start), to: .init(end), locale: language.rawValue)
            switch time {
            case .now:
                break
            case .leave(let moment):
                question.time = moment.formatted(.iso8601)
                question.timeMode = "depart"
            case .arrive(let moment):
                question.time = moment.formatted(.iso8601)
                question.timeMode = "arrive"
            }
            return Journeys(
                try await client.planJourneys(body: .json(question)).ok.body.json,
                askedAt: askedAt)
        }
    }
}
