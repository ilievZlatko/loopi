import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// Every change the city has announced: those about the rider's own lines, then
/// those that apply now, then the coming ones.
struct AlertsView: View {
    let page: AlertsPage

    @State private var attempt = 0
    @Environment(AlertsModel.self) private var model
    @Environment(SavedStore.self) private var saved
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        CityScreen(name: Text(.alertsTitle)) {
            ScreenTitle(Text(.alertsTitle))
            switch model.phase {
            case .loading:
                ProgressView()
                    .frame(maxWidth: .infinity, minHeight: 240)
            case .failed(let error):
                LoadFailedView(error: error) {
                    model.startOver()
                    attempt += 1
                }
            case .loaded(let answer):
                loaded(answer)
            }
        } footer: {
        }
        .task(id: Work(isActive: scenePhase == .active, attempt: attempt)) {
            if scenePhase == .active { await model.keepUpdating(page.city) }
        }
    }

    @ViewBuilder private func loaded(_ answer: CityAlerts) -> some View {
        if let error = model.refreshError {
            RefreshNote(error: error, since: answer.askedAt, city: page.city) { .alertsStuck($0) }
        }
        if !answer.isAvailable {
            AlertsNone(icon: .infoFill, title: .alertsUnknown, text: .alertsUnknownText)
        } else if answer.alerts.isEmpty {
            AlertsNone(icon: .checkCircleFill, title: .alertsNone, text: .alertsNoneText)
        } else {
            let now = Date.now
            let alerts = answer.split(by: Set(saved.items.lines.map(\.id)))
            group(Text(.alertsYours), alerts.own)
            group(
                Text(verbatim: page.city.name(in: .ofTheApp)),
                alerts.others.filter { !$0.isAhead(at: now) })
            group(Text(.alertsAhead), alerts.others.filter { $0.isAhead(at: now) })
        }
    }

    @ViewBuilder private func group(_ title: Text, _ alerts: [ServiceAlert]) -> some View {
        if !alerts.isEmpty {
            VStack(alignment: .leading, spacing: Space.m) {
                title
                    .textStyle(.bodyBold)
                    .accessibilityAddTraits(.isHeader)
                    .padding(.horizontal, Space.s)
                ForEach(alerts) { alert in
                    NavigationLink(value: AlertPage(alert: alert, city: page.city)) {
                        AlertCard(alert: alert, city: page.city)
                    }
                    .buttonStyle(.row)
                }
            }
        }
    }

    private struct Work: Hashable {
        let isActive: Bool
        let attempt: Int
    }
}
