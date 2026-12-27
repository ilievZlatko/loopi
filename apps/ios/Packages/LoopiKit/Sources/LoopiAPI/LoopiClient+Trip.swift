import Foundation
import LoopiCore

/// What a running trip asks for.
extension LoopiClient {
    /// The latest about a ride of the rider's trip: from its vehicle when we know
    /// which one it is, else from what leaves the rider's stop. `nil` when nobody
    /// knows more than the timetable.
    /// - Parameter vehicle: The one that we last heard makes the ride.
    public func news(
        of ride: JourneyRide, by vehicle: Vehicle.ID?, at now: Date = .now, in language: Language
    ) async throws -> RideNews? {
        if let vehicle, let news = try await news(of: ride, from: vehicle, in: language) {
            return news
        }
        // A little longer than its time: it can be late.
        if now < ride.end {
            let answer = try await departures(from: ride.from.id, in: language)
            if let news = RideNews(of: ride, in: answer) {
                guard let found = news.vehicleID, found != vehicle else { return news }
                return try await self.news(of: ride, from: found, in: language) ?? news
            }
        }
        // It has left without us knowing which vehicle it is.
        let found = try await self.vehicle(making: ride, in: language)
        guard let found, found != vehicle else { return nil }
        return try await news(of: ride, from: found, in: language)
    }

    private func news(of ride: JourneyRide, from vehicle: Vehicle.ID, in language: Language)
        async throws -> RideNews?
    {
        do {
            return RideNews(of: ride, on: try await self.ride(of: vehicle, in: language))
        } catch let error as LoopiError where error.isNoVehicle {
            return nil
        }
    }

    private func vehicle(making ride: JourneyRide, in language: Language) async throws
        -> Vehicle.ID?
    {
        for direction in 0...1 {
            do {
                let answer = try await vehicles(
                    of: ride.lineID, direction: direction, in: language)
                if let vehicle = answer.live.first(where: { $0.tripID == ride.tripID }) {
                    return vehicle.id
                }
            } catch let error as LoopiError where !error.isTemporary {
                // A line that loops has one direction.
            }
        }
        return nil
    }
}
