import Foundation
import LoopiAPI
import LoopiCore
import LoopiMap
import Observation

/// The stops of the rider's city, the live vehicles on the screen, and what the
/// rider has chosen there.
@MainActor @Observable
final class MapModel {
    /// What we know about the city's vehicles, apart from where they are.
    enum News: Equatable {
        case unknown
        case live
        /// The city has no live positions now.
        case none
        case failed(LoopiError)
    }

    private(set) var poles = StopPoles()
    private(set) var stopsError: LoopiError?
    private(set) var vehicles: [Vehicle] = []
    private(set) var news = News.unknown
    private(set) var chosen: MapMarker?
    /// The chosen vehicle as we last saw it, also when it isn't live any more.
    private(set) var chosenVehicle: Vehicle?

    var chosenStop: Stop? {
        guard case .stop(let id) = chosen else { return nil }
        return poles.stops.first { $0.id == id }
    }

    private static let pause: TimeInterval = 15

    private let client: LoopiClient
    private var cityID: City.ID?
    /// Where we last looked for vehicles, and when.
    private var looked: (area: MapArea, at: Date)?

    init(client: LoopiClient) {
        self.client = client
    }

    func choose(_ marker: MapMarker?) {
        chosen = marker
        chosenVehicle =
            if case .vehicle(let id) = marker { vehicles.first { $0.id == id } } else { nil }
    }

    /// Forgets another city.
    func open(_ city: City) {
        guard city.id != cityID else { return }
        cityID = city.id
        poles = StopPoles()
        stopsError = nil
        vehicles = []
        news = .unknown
        looked = nil
        choose(nil)
    }

    /// Asks until it has the stops. They change only with a new timetable.
    func loadStops(of city: City) async {
        while poles.stops.isEmpty, !Task.isCancelled {
            do {
                let answer = try await client.stops(in: city.id, names: .ofTheApp)
                try Task.checkCancellation()
                poles = StopPoles(answer)
                stopsError = nil
                if answer.isEmpty { return }
            } catch let error as LoopiError {
                stopsError = error
                try? await Task.sleep(for: .seconds(Self.pause))
            } catch {
                return
            }
        }
    }

    /// Asks for the vehicles in a part of the map again and again until the task
    /// is cancelled. Start it again when the map has moved.
    func keepVehicles(of city: City, in area: MapArea) async {
        dropOldVehicles()
        while !Task.isCancelled {
            let wait = timeToWait(for: area)
            if wait > 0 {
                try? await Task.sleep(for: .seconds(wait))
            } else {
                await loadVehicles(of: city, in: area.widened(limit: LoopiClient.widestArea))
            }
        }
    }

    /// An answer for a larger part serves a small move as well.
    private func timeToWait(for area: MapArea) -> TimeInterval {
        guard let looked, looked.area.contains(area) || looked.area.radius >= LoopiClient.widestArea
        else { return 0 }
        return Self.pause - Date.now.timeIntervalSince(looked.at)
    }

    private func loadVehicles(of city: City, in area: MapArea) async {
        do {
            let answer = try await client.vehicles(in: area, names: .ofTheApp)
            try Task.checkCancellation()
            // Another city's vehicles would drive between stops we don't show.
            let isHere = answer.cityID == city.id
            news = !isHere ? .unknown : answer.isLive ? .live : .none
            try await show(isHere ? answer.vehicles : [])
        } catch let error as LoopiError where error.isOutsideServiceArea {
            news = .unknown
            vehicles = []
        } catch let error as LoopiError {
            news = .failed(error)
            dropOldVehicles()
        } catch {
            // The map moved on or the screen went away.
            return
        }
        looked = (area, .now)
    }

    /// The chosen vehicle stays on the map when it leaves the part we asked for.
    private func show(_ around: [Vehicle]) async throws {
        var latest = around
        if case .vehicle(let id) = chosen {
            if let vehicle = around.first(where: { $0.id == id }) {
                chosenVehicle = vehicle
            } else {
                do {
                    let vehicle = try await client.vehicle(id, in: .ofTheApp)
                    try Task.checkCancellation()
                    latest.append(vehicle)
                    if chosen == .vehicle(id) { chosenVehicle = vehicle }
                } catch let error as LoopiError where error.isNoVehicle {
                    // Its card says so.
                }
            }
        }
        vehicles = latest
    }

    private func dropOldVehicles() {
        let now = Date.now
        if vehicles.contains(where: { !$0.isLive(at: now) }) {
            vehicles.removeAll { !$0.isLive(at: now) }
        }
    }
}
