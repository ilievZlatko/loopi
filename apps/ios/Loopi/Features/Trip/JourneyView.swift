import LoopiCore
import LoopiDesign
import SwiftUI

/// A journey step by step.
struct JourneyView: View {
    let page: JourneyPage

    @State private var model: JourneyModel
    @Environment(AlertsModel.self) private var alerts
    @Environment(Navigator.self) private var navigator
    @Environment(\.scenePhase) private var scenePhase

    init(page: JourneyPage) {
        self.page = page
        _model = State(initialValue: JourneyModel(page: page, client: .ofTheApp))
    }

    var body: some View {
        CityScreen(name: Text(.routesTitle(page.trip.to.title))) {
            TimelineView(.periodic(from: .now, by: 5)) { timeline in
                if let journey = model.journey(at: timeline.date) {
                    VStack(alignment: .leading, spacing: Space.l) {
                        header(journey, at: timeline.date)
                        notes(on: journey)
                        JourneySteps(journey: journey, trip: page.trip, city: page.city)
                    }
                }
            }
        } footer: {
            Button {
                guard let journey = model.journey(at: .now) else { return }
                navigator[navigator.tab].append(
                    JourneyMapPage(journey: journey, trip: page.trip, city: page.city))
            } label: {
                HStack(spacing: Space.s) {
                    IconView(.mapTrifoldFill, size: 22)
                    Text(.routeMap)
                }
            }
            .buttonStyle(.main)
            .controlSize(.large)
        }
        .task(id: scenePhase) {
            if scenePhase == .active { await model.keepUpdating() }
        }
        .task(id: scenePhase) {
            if scenePhase == .active { await alerts.keepUpdating(page.city) }
        }
    }

    private func header(_ journey: Journey, at now: Date) -> some View {
        VStack(alignment: .leading, spacing: Space.xs) {
            Text(.timeMinutes(journey.minutes))
                .textStyle(.minutesLarge)
            Text(
                .routeHeader(
                    page.trip.to.title, journey.end.tripTime(in: page.city, seenAt: now))
            )
            .textStyle(.rowBold)
        }
        .padding(.horizontal, Space.s)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
    }

    @ViewBuilder private func notes(on journey: Journey) -> some View {
        VStack(spacing: Space.s) {
            if let error = model.refreshError {
                RefreshNote(error: error, since: model.known.askedAt, city: page.city)
            }
            if model.known.isFromEndedTimetable {
                NoteView(icon: .clock, text: Text(.nowDataEnded))
            }
            LineAlerts(
                lines: journey.rides.map { .init(id: $0.lineID, name: $0.line) }, city: page.city)
        }
    }
}
