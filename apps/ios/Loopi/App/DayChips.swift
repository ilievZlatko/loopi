import LoopiCore
import LoopiDesign
import SwiftUI

/// Which day's timetable to show: today, one of the next two, or any other.
struct DayChips: View {
    /// `nil` is today, also when today becomes another day.
    @Binding var day: ServiceDay?
    let timeZone: TimeZone

    @State private var isPicking = false

    /// How far ahead a day can be, in days.
    private static let farthest = 90

    var body: some View {
        let today = ServiceDay(of: .now, in: timeZone)
        let next = [today.adding(days: 1), today.adding(days: 2)]
        let isOther = day.map { !next.contains($0) } ?? false
        ChipRow {
            Button {
                day = nil
            } label: {
                Text(.dayToday)
            }
            .buttonStyle(.chip(isSelected: day == nil))
            ForEach(next, id: \.self) { other in
                Button {
                    day = other
                } label: {
                    Text(other.shortName)
                }
                .buttonStyle(.chip(isSelected: day == other))
                .accessibilityLabel(other.fullName)
            }
            Button {
                isPicking = true
            } label: {
                if isOther, let day { Text(day.shortName) } else { Text(.dayPick) }
            }
            .buttonStyle(.chip(isSelected: isOther))
            .accessibilityHint(Text(.dayPick))
        }
        .sheet(isPresented: $isPicking) {
            DayPicker(
                day: day ?? today, days: today...today.adding(days: Self.farthest),
                timeZone: timeZone
            ) { day = $0 == today ? nil : $0 }
            .limitedTextSize()
        }
    }
}
