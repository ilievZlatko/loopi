import LoopiCore
import SwiftUI

/// Says that the city changed something on these lines, and leads to it.
struct LineAlerts: View {
    struct NamedLine: Hashable {
        let id: Line.ID
        /// `nil` where the page itself says which line it is.
        let name: String?
    }

    let lines: [NamedLine]
    let city: City

    @Environment(AlertsModel.self) private var alerts
    @Environment(Navigator.self) private var navigator

    var body: some View {
        ForEach(found, id: \.alert.id) { found in
            NoteView(
                icon: found.alert.effect.icon, text: Text(verbatim: words(about: found)),
                action: (
                    .alertsRead,
                    {
                        navigator[navigator.tab].append(AlertPage(alert: found.alert, city: city))
                    }
                ))
        }
    }

    private struct Found {
        let line: NamedLine
        let alert: ServiceAlert
    }

    /// An alert about two of the lines is there once.
    private var found: [Found] {
        var seen = Set<ServiceAlert.ID>()
        return lines.flatMap { line in
            alerts.alerts(about: line.id, in: city)
                .filter { seen.insert($0.id).inserted }
                .map { Found(line: line, alert: $0) }
        }
    }

    private func words(about found: Found) -> String {
        let effect = String(localized: found.alert.effect.title)
        let words =
            found.alert.startName(in: city).map {
                String(localized: .alertsEffectFrom(effect, $0))
            } ?? effect
        return found.line.name.map { "\($0): \(words)" } ?? words
    }
}
