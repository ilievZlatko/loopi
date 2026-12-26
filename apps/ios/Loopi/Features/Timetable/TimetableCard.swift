import LoopiCore
import LoopiDesign
import SwiftUI

/// The times of one line to one place: a row for each hour, with its minutes.
struct TimetableCard: View {
    let table: StopDay.Table
    let day: ServiceDay
    /// `nil` on another day, when nothing has left yet.
    let now: Date?
    let timeZone: String

    private static let rowHeight: CGFloat = 40

    @State private var showsEarlier = false
    @ScaledMetric(relativeTo: .title2) private var hourWidth: CGFloat = 44
    /// With AM or PM.
    @ScaledMetric(relativeTo: .title2) private var longHourWidth: CGFloat = 68
    @ScaledMetric(relativeTo: .title3) private var minuteWidth: CGFloat = 52

    var body: some View {
        let next = now.flatMap(table.next(at:))
        let hours = showsEarlier ? table.hours : table.hours.filter { !isOver($0) }
        VStack(alignment: .leading, spacing: 0) {
            header
                .padding(.bottom, Space.m)
            if hours.count < table.hours.count {
                RowLine()
                Button {
                    showsEarlier = true
                } label: {
                    HStack {
                        Text(.timetableEarlier).textStyle(.bodyBold)
                        Spacer()
                        IconView(.caretDown, size: 18)
                    }
                }
                .buttonStyle(.row)
            }
            ForEach(hours) { hour in
                RowLine()
                row(hour, next: next)
            }
        }
        .padding(18)
        .glassCard()
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(.timetableLine(table.line, table.id.destination))
                .textStyle(.rowBold)
                .accessibilityLabel(Text(.nowDepartureLabel(table.line, table.id.destination)))
                .accessibilityAddTraits(.isHeader)
            StatusLabel(.timetable, Text(.timetableFrom(day.dateName)))
        }
    }

    private func row(_ hour: StopDay.Table.Hour, next: Departure?) -> some View {
        HStack(alignment: .top, spacing: Space.s) {
            Text(verbatim: hour.id.hourName(in: timeZone))
                .textStyle(.headingBold)
                .lineLimit(1)
                .frame(
                    width: Locale.current.hasTwelveHours ? longHourWidth : hourWidth,
                    alignment: .leading
                )
                .frame(minHeight: Self.rowHeight)
            LazyVGrid(
                columns: [GridItem(.adaptive(minimum: minuteWidth), spacing: Space.xs)],
                alignment: .leading, spacing: Space.xs
            ) {
                ForEach(hour.departures.indices, id: \.self) { index in
                    minute(hour.departures[index], isNext: hour.departures[index] == next)
                }
            }
        }
        .padding(.vertical, Space.s)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(
            Text(
                hour.departures.map { $0.scheduledTime.clockTime(in: timeZone) }
                    .formatted(.list(type: .and, width: .narrow))))
    }

    private func minute(_ departure: Departure, isNext: Bool) -> some View {
        let hasLeft = now.map { departure.scheduledTime < $0 } ?? false
        return Text(verbatim: departure.scheduledTime.minuteName(in: timeZone))
            .textStyle(.headingMedium)
            .monospacedDigit()
            .foregroundStyle(isNext ? .actionGot : hasLeft ? .textSub : .textInk)
            .frame(maxWidth: .infinity, minHeight: Self.rowHeight)
            .background {
                if isNext { Capsule().fill(.actionGo) }
            }
    }

    /// Whether everything in an hour left before this hour began.
    private func isOver(_ hour: StopDay.Table.Hour) -> Bool {
        guard let now else { return false }
        return hour.id.addingTimeInterval(3600) <= now
    }
}
