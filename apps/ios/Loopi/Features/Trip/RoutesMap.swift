import LoopiCore
import LoopiDesign
import LoopiMap
import SwiftUI

/// The chosen way on the map, and all of them in a panel over it.
struct RoutesMap: View {
    let trip: Trip
    let city: City
    /// `nil` until we have one.
    let answer: Journeys?
    let ends: RoutesModel.Ends?
    let refreshError: LoopiError?
    @Binding var order: JourneyOrder
    @Binding var chosen: Journey.ID?
    let pickTime: () -> Void
    let retry: () -> Void

    @State private var size = CGSize.zero
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.periodic(from: .now, by: 5)) { timeline in
            let list = (answer?.current(at: timeline.date) ?? [])
                .ordered(by: order, isToArrive: trip.time.isToArrive)
            let shown = list.first { $0.id == chosen } ?? list.first
            JourneyMap(
                journey: shown, trip: trip, city: city,
                ends: [ends?.start, ends?.end].compactMap(\.self), size: size
            )
            // Beside a wide map the panel leaves more of it free.
            .safeAreaInset(edge: .leading, spacing: 0) {
                if isWide {
                    panel(list, shown: shown, at: timeline.date)
                        .frame(width: min(400, size.width * 0.5))
                        .frame(maxHeight: .infinity, alignment: .bottom)
                        .padding(.leading, Space.l)
                        .padding(.vertical, Space.s)
                }
            }
            .safeAreaInset(edge: .bottom, spacing: 0) {
                if !isWide {
                    panel(list, shown: shown, at: timeline.date)
                        .frame(maxWidth: 560)
                        .padding(.horizontal, Space.s)
                        .padding(.bottom, Space.xs)
                }
            }
        }
        .onGeometryChange(for: CGSize.self, of: \.size) { size = $0 }
    }

    private var isWide: Bool { size.width > size.height && size.width >= 600 }

    private func panel(_ list: [Journey], shown: Journey?, at now: Date) -> some View {
        RoutesPanel(
            trip: trip, city: city, answer: answer, list: list, shown: shown,
            refreshError: refreshError, now: now, order: $order,
            highest: max(140, size.height * (isWide ? 1 : 0.6) - 170),
            choose: choose, pickTime: pickTime, retry: retry)
    }

    private func choose(_ journey: Journey) {
        withAnimation(reduceMotion ? nil : .snappy(duration: 0.25)) { chosen = journey.id }
    }
}
