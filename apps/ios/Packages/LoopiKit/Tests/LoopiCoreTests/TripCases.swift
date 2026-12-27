import Foundation

@testable import LoopiCore

/// The trip and the answers that every platform tests with, in
/// `contracts/fixtures/trip`.
struct TripCases: Decodable {
    struct Part: Decodable {
        let leg: Int
        let start: Double
        let length: Double
    }
    struct Clock: Decodable {
        let why: String
        let now: Date
        let distance: Double
    }
    struct Position: Decodable {
        let why: String
        let lat: Double
        let lon: Double
        let metersOff: Double
        let distance: Double?
    }
    struct Point: Decodable {
        let distance: Double
        let lat: Double
        let lon: Double
    }
    struct RideStops: Decodable {
        struct Mark: Decodable {
            let name: String
            let distance: Double
        }
        let leg: Int
        let stops: [Mark]
    }
    struct NextStop: Decodable {
        struct Next: Decodable {
            let leg: Int
            let name: String
            let stopsLeft: Int
        }
        let distance: Double
        let next: Next?
    }
    struct Step: Decodable {
        struct Answer: Decodable {
            let kind: String
            let to: String?
            let last: Bool?
            let stop: String?
            let departs: Date?
            let minutes: Int?
            let leg: Int?
        }
        let now: Date
        let step: Answer
    }
    struct Over: Decodable {
        let now: Date
        let over: Bool
    }
    struct Alert: Decodable {
        let key: String
        let kind: String
        let leg: Int?
        let stop: String?
        let due: Date
        let until: Date?
        let fromDistance: Double?
        let pastDistance: Double?
    }
    struct Due: Decodable {
        let why: String
        let now: Date
        let distance: Double?
        let shown: [String]
        let due: [String]
    }
    struct Upcoming: Decodable {
        let now: Date
        let keys: [String]
    }
    struct Boarding: Decodable {
        let why: String
        let now: Date
        let distance: Double?
        let boarded: [Int]
        let askAboutLeg: Int?
    }
    struct Fix: Decodable {
        let why: String
        let accuracyMeters: Double?
        let ageSeconds: Double?
        let usable: Bool
    }
    struct OffRoute: Decodable {
        struct Step: Decodable {
            let second: Double
            let metersOff: Double?
            let riderSays: String?
            let offerNewRoute: Bool
        }
        let why: String
        let steps: [Step]
    }
    struct Arrival: Decodable {
        let arrivedAt: Date
        let tripSeconds: Double
        let minutesEarly: Int
        let rideMeters: Double
        let walkMeters: Double
    }

    let rules: [String: Double]
    let legs: [Part]
    let scheduledDistance: [Clock]
    let position: [Position]
    let pointAt: [Point]
    let rideStops: [RideStops]
    let nextStop: [NextStop]
    let currentStep: [Step]
    let tripOver: [Over]
    let alerts: [Alert]
    let dueAlerts: [Due]
    let upcomingAlerts: [Upcoming]
    let boarding: [Boarding]
    let fixes: [Fix]
    let offRoute: [OffRoute]
    let arrival: [Arrival]

    static let all = try! read(TripCases.self, "cases")
    static let journey = try! read(SampleTrip.self, "journey").journey

    private static func read<Value: Decodable>(_ type: Value.Type, _ name: String) throws -> Value {
        var root = URL(filePath: #filePath)
        for _ in 1...7 { root.deleteLastPathComponent() }
        let data = try Data(
            contentsOf: root.appending(path: "contracts/fixtures/trip/\(name).json"))
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        decoder.dateDecodingStrategy = .custom { decoder in
            let text = try decoder.singleValueContainer().decode(String.self)
            return try Date(
                text,
                strategy: .iso8601.year().month().day()
                    .time(includingFractionalSeconds: true))
        }
        return try decoder.decode(type, from: data)
    }
}

/// `journey.json`, in the shape of the API's answer without ids.
private struct SampleTrip: Decodable {
    struct Place: Decodable {
        let name: String?
        let lat: Double
        let lon: Double

        var stop: Stop {
            Stop(
                id: name ?? "", name: name ?? "",
                location: Coordinate(latitude: lat, longitude: lon))
        }
    }
    struct Line: Decodable {
        let name: String
    }
    struct Leg: Decodable {
        let departureTime: Date
        let arrivalTime: Date
        let distanceMeters: Double
        let from: Place
        let to: Place
        let line: Line?
        let headsign: String?
        let stops: [Place]
        let geometry: String
    }
    let legs: [Leg]

    var journey: Journey {
        Journey(
            legs: legs.enumerated().map { index, leg in
                let path = RoutePath(polyline: leg.geometry)!
                guard let line = leg.line else {
                    return .walk(
                        JourneyWalk(
                            start: leg.departureTime, end: leg.arrivalTime,
                            metres: leg.distanceMeters, path: path))
                }
                return .ride(
                    JourneyRide(
                        tripID: "trip \(index)", lineID: line.name, line: line.name, mode: .bus,
                        destination: leg.headsign ?? "", from: leg.from.stop, to: leg.to.stop,
                        between: leg.stops.map(\.stop), start: leg.departureTime,
                        end: leg.arrivalTime, scheduledStart: leg.departureTime,
                        scheduledEnd: leg.arrivalTime, certainty: .scheduled, seenAt: nil,
                        vehicleID: nil, metres: leg.distanceMeters, path: path))
            }, isBest: true)
    }
}
