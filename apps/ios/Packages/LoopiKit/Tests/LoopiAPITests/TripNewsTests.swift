import Foundation
import LoopiCore
import Testing

@testable import LoopiAPI

/// Tram 27 on its way to Manastirski Livadi, as in `vehicle.json`.
struct TripNewsTests {
    private func ride(trip: String = "sofia:TM55-TM1652-6-11-4252047960") throws -> JourneyRide {
        let latest = try #require(
            try VehicleRideAnswer.ride(from: fixture("vehicle")))
        let from = latest.calls[0]
        let to = latest.calls[2]
        return JourneyRide(
            tripID: trip, lineID: "sofia:TM55", line: "27", mode: .tram, destination: "",
            from: from.stop, to: to.stop, between: [latest.calls[1].stop],
            start: from.scheduledTime, end: to.scheduledTime, scheduledStart: from.scheduledTime,
            scheduledEnd: to.scheduledTime, certainty: .scheduled, seenAt: nil, vehicleID: nil,
            metres: 900, path: RoutePath([from.stop.location, to.stop.location]))
    }

    private func news(
        of ride: JourneyRide, by vehicle: Vehicle.ID?, minutesAfterStart minutes: Double = -2,
        _ answers: [ScriptedTransport.Answer]
    ) async throws -> (news: RideNews?, operations: [String]) {
        let transport = ScriptedTransport(answers)
        let client = LoopiClient(address: URL(string: "https://example.com")!, transport: transport)
        let news = try await client.news(
            of: ride, by: vehicle, at: ride.start + minutes * 60, in: .english)
        return (news, await transport.operations)
    }

    @Test func `asks the vehicle it knows`() async throws {
        let ride = try ride()
        let answer = try await news(of: ride, by: "sofia:TM2341", [.ok(try fixture("vehicle"))])
        #expect(answer.operations == ["getVehicle"])
        #expect(answer.news?.vehicle?.id == "sofia:TM2341")
        #expect(answer.news?.start != nil)
        #expect(answer.news?.times.isEmpty == false)
        #expect(answer.news?.certainty == .live)
    }

    @Test func `a silent vehicle leaves the timetable of the stop`() async throws {
        // The first tram in the list is another one.
        let departures = try fixture("next-departures")
        let ride = try ride(trip: "sofia:TM34-TM125-1-19-32462980720")
        let answer = try await news(
            of: ride, by: "sofia:TM2366",
            [.refused(404, "vehicle_not_found"), .ok(departures)])
        #expect(answer.operations == ["getVehicle", "listNextDepartures"])
        #expect(answer.news?.vehicleID == "sofia:TM2366")
        #expect(answer.news?.vehicle == nil)
    }

    @Test func `finds the vehicle of a ride that has left`() async throws {
        let trams = String(decoding: try fixture("line-vehicles"), as: UTF8.self)
            .replacing("sofia:TM27-TM1846-2-12-13066746630", with: try ride().tripID)
            .replacing("sofia:TM2047", with: "sofia:TM2341")
        let answer = try await news(
            of: try ride(), by: nil, minutesAfterStart: 1,
            [
                .ok(try fixture("next-departures")), .ok(Data(trams.utf8)),
                .ok(try fixture("vehicle")),
            ])
        #expect(answer.operations == ["listNextDepartures", "getLineVehicles", "getVehicle"])
        #expect(answer.news?.vehicleID == "sofia:TM2341")
    }

    @Test func `knows nothing in a city without live times`() async throws {
        let none = Data(
            #"{"at":"2026-12-26T12:02:03.896Z","live":"none","timetable_estimated":false,"vehicles":[]}"#
                .utf8)
        let answer = try await news(
            of: try ride(), by: nil,
            [.ok(try fixture("next-departures")), .ok(none), .ok(none)])
        #expect(answer.news == nil)
    }

    @Test func `says when there is no connection`() async throws {
        let ride = try ride()
        await #expect(throws: LoopiError.offline) {
            try await news(of: ride, by: "sofia:TM2341", [.offline])
        }
    }
}

private enum VehicleRideAnswer {
    static func ride(from data: Data) throws -> VehicleRide? {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom { decoder in
            try APIDateTranscoder().decode(
                try decoder.singleValueContainer().decode(String.self))
        }
        return VehicleRide(
            try decoder.decode(Components.Schemas.VehicleDetailDto.self, from: data))
    }
}
