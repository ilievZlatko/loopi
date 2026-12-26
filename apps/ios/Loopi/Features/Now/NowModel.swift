import Foundation
import LoopiAPI
import LoopiCore
import Observation

/// What leaves near the rider, or in the centre of their city when we don't
/// know where they are or they are somewhere else.
@MainActor @Observable
final class NowModel {
    struct Question: Hashable {
        let city: City
        /// The rider's, when we know it.
        let position: Coordinate?
    }

    /// Where the stops shown are.
    enum Place: Equatable {
        case nearRider
        /// The city's centre, because we don't know where the rider is.
        case center
        /// The centre, because the rider is outside every city.
        case centerFromOutside
        /// The centre, because the rider is in another of our cities.
        case centerFromOtherCity(City.ID)
    }

    enum Phase: Equatable {
        case loading
        case loaded(NearbyDepartures, Place)
        case failed(LoopiError)
    }

    private(set) var phase = Phase.loading
    /// Why the last answer couldn't be renewed. What we have stays on screen.
    private(set) var refreshError: LoopiError?
    private(set) var stopID: Stop.ID?

    private let client: LoopiClient
    private var asked: Question?
    /// The stop the rider picked, not the one we picked for them.
    private var pickedStopID: Stop.ID?
    /// A position that turned out not to be in the city, so we ask only once.
    private var away: (question: Question, place: Place)?

    init(client: LoopiClient) {
        self.client = client
    }

    func pick(_ stop: Stop.ID) {
        pickedStopID = stop
        stopID = stop
    }

    /// Asks again and again until the task is cancelled.
    func keepUpdating(_ question: Question) async {
        if question.city.id != asked?.city.id {
            phase = .loading
            pickedStopID = nil
            stopID = nil
        }
        while !Task.isCancelled {
            await load(question)
            try? await Task.sleep(for: pause)
        }
    }

    func startOver() {
        phase = .loading
    }

    func load(_ question: Question) async {
        do {
            let (answer, place) = try await answer(to: question)
            // An answer that comes too late belongs to another city or place.
            try Task.checkCancellation()
            // Until the rider moves, the stop on screen stays the same.
            let kept = question == asked ? stopID : nil
            stopID = answer.stop(chosen: pickedStopID ?? kept, at: .now)?.id
            asked = question
            refreshError = nil
            phase = .loaded(answer, place)
        } catch let error as LoopiError {
            if case .loaded = phase { refreshError = error } else { phase = .failed(error) }
        } catch {
            // The screen went away. It asks again when it comes back.
        }
    }

    private func answer(to question: Question) async throws -> (NearbyDepartures, Place) {
        if let position = question.position, question != away?.question {
            do {
                let answer = try await departures(near: position)
                if answer.cityID == question.city.id { return (answer, .nearRider) }
                away = (question, .centerFromOtherCity(answer.cityID))
            } catch let error as LoopiError where error.isOutsideServiceArea {
                away = (question, .centerFromOutside)
            }
        }
        let place = question.position == nil ? .center : away?.place ?? .center
        return (try await departures(near: question.city.center), place)
    }

    private func departures(near point: Coordinate) async throws -> NearbyDepartures {
        try await client.departures(near: point, in: .ofTheApp)
    }

    /// Live times change all the time, a timetable doesn't.
    private var pause: Duration {
        guard refreshError == nil, case .loaded(let answer, _) = phase else { return .seconds(20) }
        return .seconds(answer.hasLiveTimes ? 20 : 60)
    }
}
