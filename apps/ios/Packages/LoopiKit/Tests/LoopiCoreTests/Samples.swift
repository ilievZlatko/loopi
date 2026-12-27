import Foundation

@testable import LoopiCore

extension Date {
    static let sampleNow = Date(timeIntervalSince1970: 1_798_281_840)
}

extension Departure {
    /// Times in minutes from `sampleNow`.
    static func sample(
        line: String = "17", to destination: String = "Sea Garden", in minutes: Double,
        scheduledIn scheduled: Double? = nil, _ certainty: Certainty = .live, seenAt: Date? = nil
    ) -> Departure {
        Departure(
            tripID: "varna:\(line)", lineID: "varna:\(line)", line: line, mode: .bus,
            destination: destination, time: .sampleNow + minutes * 60,
            scheduledTime: .sampleNow + (scheduled ?? minutes) * 60, certainty: certainty,
            seenAt: seenAt)
    }
}

extension NearbyStop {
    static func sample(_ id: String, metres: Double, _ departures: [Departure]) -> NearbyStop {
        NearbyStop(
            stop: Stop(id: id, name: id, location: Coordinate(latitude: 43.2, longitude: 27.9)),
            metres: metres, departures: departures)
    }
}

extension NearbyDepartures {
    static func sample(_ departures: [Departure]) -> NearbyDepartures {
        NearbyDepartures(
            cityID: "varna", at: .sampleNow, isFromEndedTimetable: false,
            stops: [.sample("a", metres: 100, departures)])
    }
}

extension City {
    static let sample = City(
        id: "varna", names: [.english: "Varna"],
        center: Coordinate(latitude: 43.2, longitude: 27.9), area: nil,
        timeZone: "Europe/Sofia", isLive: true,
        credit: DataCredit(name: "Source", address: nil))
}
