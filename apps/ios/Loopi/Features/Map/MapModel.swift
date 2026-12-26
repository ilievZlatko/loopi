import Foundation
import LoopiAPI
import LoopiCore
import LoopiMap
import LoopiStore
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
    private(set) var chosen: MapChoice?
    /// How many times the rider chose: the same line again brings it back on the
    /// screen.
    private(set) var choices = 0

    var chosenStop: Stop? {
        guard case .stop(let id) = chosen else { return nil }
        return poles.stop(id)
    }

    private static let pause: TimeInterval = 15

    private let client: LoopiClient
    private let copies: OfflineCopies
    private var cityID: City.ID?
    /// Whether the stops are today's, and not a copy.
    private var hasFreshStops = false
    /// Where we last looked for vehicles, and when.
    private var looked: (area: MapArea, at: Date)?

    init(client: LoopiClient, copies: OfflineCopies) {
        self.client = client
        self.copies = copies
    }

    func choose(_ choice: MapChoice?) {
        chosen = choice
        choices += 1
    }

    /// Forgets another city.
    func open(_ city: City) {
        guard city.id != cityID else { return }
        // A line can be chosen before the map is open for the first time.
        if cityID != nil { choose(nil) }
        cityID = city.id
        poles = StopPoles()
        hasFreshStops = false
        stopsError = nil
        vehicles = []
        news = .unknown
        looked = nil
    }

    /// Asks until it has the stops. They change only with a new timetable.
    /// Until then the copy from last time shows them.
    func loadStops(of city: City) async {
        let key = CopyKey.stops(in: city.id, names: .ofTheApp)
        if poles.stops.isEmpty, let copy = await copies.kept(key), !Task.isCancelled {
            poles = StopPoles(copy.value)
        }
        while !hasFreshStops, !Task.isCancelled {
            do {
                let answer = try await client.stops(in: city.id, names: .ofTheApp)
                try Task.checkCancellation()
                let latest = StopPoles(answer)
                // The map draws them all again when they change.
                if latest != poles { poles = latest }
                hasFreshStops = true
                stopsError = nil
                if !answer.isEmpty { await copies.keep(answer, as: key) }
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
            vehicles = isHere ? answer.vehicles : []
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

    private func dropOldVehicles() {
        let now = Date.now
        if vehicles.contains(where: { !$0.isLive(at: now) }) {
            vehicles.removeAll { !$0.isLive(at: now) }
        }
    }
}
