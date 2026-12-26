import LoopiCore
import LoopiDesign
import SwiftUI

/// The ways to get there under each other, and what matters most in their order.
struct RoutesPanel: View {
    let trip: Trip
    let city: City
    let answer: Journeys?
    let list: [Journey]
    let shown: Journey?
    let refreshError: LoopiError?
    let now: Date
    @Binding var order: JourneyOrder
    /// How high the list may be.
    let highest: CGFloat
    let choose: (Journey) -> Void
    let pickTime: () -> Void
    let retry: () -> Void

    @Environment(Navigator.self) private var navigator

    /// A first way that leaves later than this is worth a word, in minutes.
    private static let soon = 45.0

    var body: some View {
        VStack(alignment: .leading, spacing: Space.m) {
            chips
            NoHigher(limit: highest) {
                VStack(alignment: .leading, spacing: Space.s) { content }
                    .padding(.horizontal, Space.m)
                    .padding(.vertical, 2)
            }
            if let shown { mainButton(shown) }
        }
        .foregroundStyle(.textInk)
        .padding(.vertical, Space.m)
        .clipShape(.rect(cornerRadius: Radius.sheet))
        .glass(.sheet, in: .rect(cornerRadius: Radius.sheet))
    }

    private var chips: some View {
        ChipRow(margin: Space.m) {
            Button(action: pickTime) {
                HStack(spacing: Space.s) {
                    IconView(.clock, size: 18, growsLike: .subheadline)
                    Text(verbatim: trip.time.title(in: city))
                }
            }
            .buttonStyle(.chip(isSelected: false))
            ForEach(JourneyOrder.allCases, id: \.self) { other in
                Button {
                    withAnimation(.snappy(duration: 0.25)) { order = other }
                    if let first = list.ordered(by: other, isToArrive: trip.time.isToArrive).first {
                        choose(first)
                    }
                } label: {
                    Text(other.title)
                }
                .buttonStyle(.chip(isSelected: order == other))
            }
        }
        .padding(.horizontal, Space.m)
    }

    @ViewBuilder private var content: some View {
        if let answer, let shown, let scale {
            if let refreshError {
                RefreshNote(error: refreshError, since: answer.askedAt, city: city)
            }
            if answer.isFromEndedTimetable {
                NoteView(icon: .warningFill, text: Text(.nowDataEnded))
            }
            if trip.time == .now, let first = list.map(\.start).min(),
                first.timeIntervalSince(now) / 60 > Self.soon
            {
                NoteView(
                    icon: .moon,
                    text: Text(.routesLater(first.tripTime(in: city, seenAt: now))))
            }
            ForEach(list) { journey in
                if needsLine(above: journey) { RowLine().padding(.horizontal, Space.l) }
                RouteOption(
                    journey: journey, isChosen: journey.id == shown.id, now: now, scale: scale,
                    city: city
                ) {
                    choose(journey)
                }
            }
        } else if answer != nil, let refreshError {
            // All of them have left, and there is no connection for new ones.
            NoteView(
                icon: refreshError.icon, text: Text(refreshError.title),
                action: (.actionRetry, retry))
        } else {
            HStack(spacing: Space.m) {
                ProgressView()
                Text(.routesLooking).textStyle(.bodyBold)
            }
            .frame(maxWidth: .infinity, minHeight: 140)
        }
    }

    /// Between two rows, but not beside the card.
    private func needsLine(above journey: Journey) -> Bool {
        guard let index = list.firstIndex(of: journey), index > 0 else { return false }
        return journey.id != shown?.id && list[index - 1].id != shown?.id
    }

    private var scale: ClosedRange<Date>? {
        guard let first = list.map(\.start).min(), let last = list.map(\.end).max(), first <= last
        else { return nil }
        return first...last
    }

    private func mainButton(_ journey: Journey) -> some View {
        Button {
            guard let answer else { return }
            navigator[navigator.tab].append(
                JourneyPage(id: journey.id, trip: trip, city: city, answer: answer))
        } label: {
            if let ride = journey.rides.first {
                Text(.routeGo(ride.line))
            } else {
                Text(.routeGoOnFoot)
            }
        }
        .buttonStyle(.main)
        .controlSize(.large)
        .padding(.horizontal, Space.m)
    }
}

extension JourneyOrder {
    var title: LocalizedStringResource {
        switch self {
        case .best: .routesBest
        case .fastest: .routesFastest
        case .lessWalking: .routesLessWalking
        case .fewerChanges: .routesFewerChanges
        }
    }
}
