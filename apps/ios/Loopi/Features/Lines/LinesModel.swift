import LoopiAPI
import LoopiCore
import Observation

/// The lines of the rider's city.
@MainActor @Observable
final class LinesModel {
    enum Phase: Equatable {
        case loading
        case loaded([Line])
        case failed(LoopiError)
    }

    private(set) var phase = Phase.loading

    private let client: LoopiClient
    private var cityID: City.ID?

    init(client: LoopiClient) {
        self.client = client
    }

    func startOver() {
        phase = .loading
    }

    /// Asks each time the rider comes back: whether a line is live can change.
    func load(_ city: City) async {
        if cityID != city.id {
            cityID = city.id
            phase = .loading
        }
        do {
            let lines = try await client.lines(in: city.id, names: .ofTheApp)
            try Task.checkCancellation()
            phase = .loaded(lines)
        } catch let error as LoopiError {
            // The lines we have are as good as new.
            if case .loaded = phase { return }
            phase = .failed(error)
        } catch {
            return
        }
    }
}
