import LoopiCore
import LoopiDesign
import SwiftUI

/// The calendar to pick a day from.
struct DayPicker: View {
    let days: ClosedRange<ServiceDay>
    let timeZone: TimeZone
    let pick: (ServiceDay) -> Void

    @State private var moment: Date
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var scheme

    init(
        day: ServiceDay, days: ClosedRange<ServiceDay>, timeZone: TimeZone,
        pick: @escaping (ServiceDay) -> Void
    ) {
        self.days = days
        self.timeZone = timeZone
        self.pick = pick
        _moment = State(initialValue: day.noon)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: Space.l) {
                DatePicker(
                    selection: $moment, in: days.lowerBound.noon...days.upperBound.noon,
                    displayedComponents: .date
                ) {
                    Text(.dayPick)
                }
                .datePickerStyle(.graphical)
                .environment(\.timeZone, timeZone)
                .tint(AuraColor.textInk.color(in: scheme))
                Button {
                    pick(ServiceDay(of: moment, in: timeZone))
                    dismiss()
                } label: {
                    Text(.dayShow)
                }
                .buttonStyle(.main)
            }
            .padding(Space.l)
        }
        .foregroundStyle(.textInk)
        .scrollBounceBehavior(.basedOnSize)
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .presentationBackground { AuraBackground() }
    }
}
