import LoopiAPI
import LoopiCore
import Observation

@Observable
final class CitiesModel {
    enum Phase: Equatable {
        case loading
        case loaded([City])
        case failed(LoopiError)
    }

    private(set) var phase = Phase.loading
    private let client: LoopiClient

    var all: [City] {
        if case .loaded(let cities) = phase { cities } else { [] }
    }

    init(client: LoopiClient) {
        self.client = client
    }

    func load() async {
        if case .failed = phase { phase = .loading }
        do {
            phase = .loaded(try await client.cities())
        } catch let error as LoopiError {
            // A failed refresh doesn't take away the cities already shown.
            if case .loaded = phase { return }
            phase = .failed(error)
        } catch {
            // The screen went away. It loads again when it comes back.
        }
    }
}
