import Foundation
import LoopiAPI
import LoopiCore
import LoopiStore
import Observation

/// The lines of the rider's city. One for the whole app: the saved ones are among them.
@MainActor @Observable
final class LinesModel {
    enum Phase: Equatable {
        case loading
        case loaded([Line])
        case failed(LoopiError)
    }

    private(set) var phase = Phase.loading
    /// When we got the lines.
    private(set) var askedAt = Date.distantPast
    /// Why the last answer couldn't be renewed. What we have stays on screen.
    private(set) var refreshError: LoopiError?
    private(set) var news = LinesNews.checking

    var all: [Line] {
        if case .loaded(let lines) = phase { lines } else { [] }
    }

    private static let pause = Duration.seconds(15)

    private let client: LoopiClient
    private let copies: OfflineCopies
    private var cityID: City.ID?

    init(client: LoopiClient, copies: OfflineCopies) {
        self.client = client
        self.copies = copies
    }

    func startOver() {
        phase = .loading
    }

    /// Asks each time the rider comes back, because whether a line is live can
    /// change, and again and again when that fails.
    func load(_ city: City) async {
        if cityID != city.id {
            cityID = city.id
            refreshError = nil
            news = .checking
            phase = .loading
        }
        let key = CopyKey.lines(in: city.id, names: .ofTheApp)
        if case .loading = phase, let copy = await copies.kept(key), !Task.isCancelled {
            show(copy.value, from: copy.at, .checking)
        }
        while !Task.isCancelled {
            do {
                let lines = try await client.lines(in: city.id, names: .ofTheApp)
                try Task.checkCancellation()
                refreshError = nil
                show(lines, from: .now, .known)
                return await copies.keep(lines.map(\.withoutNews), as: key)
            } catch let error as LoopiError {
                guard !Task.isCancelled else { return }
                news = .missing
                if case .loaded = phase { refreshError = error } else { phase = .failed(error) }
            } catch {
                return
            }
            try? await Task.sleep(for: Self.pause)
        }
    }

    private func show(_ lines: [Line], from moment: Date, _ news: LinesNews) {
        phase = .loaded(lines)
        askedAt = moment
        self.news = news
    }
}
