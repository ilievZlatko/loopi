import LoopiCore
import LoopiDesign
import SwiftUI

/// When to leave, or when to be there.
struct TripTimeSheet: View {
    let city: City
    let pick: (Trip.Time) -> Void

    private enum Kind: CaseIterable {
        case now, leave, arrive

        var title: LocalizedStringResource {
            switch self {
            case .now: .planNow
            case .leave: .planLeave
            case .arrive: .planArrive
            }
        }
    }

    @State private var kind: Kind
    @State private var moment: Date
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var scheme

    /// Farther ahead no city has a timetable, in days.
    private static let farthest = 30

    init(time: Trip.Time, city: City, pick: @escaping (Trip.Time) -> Void) {
        self.city = city
        self.pick = pick
        switch time {
        case .now:
            _kind = State(initialValue: .now)
            _moment = State(initialValue: .now)
        case .leave(let moment):
            _kind = State(initialValue: .leave)
            _moment = State(initialValue: moment)
        case .arrive(let moment):
            _kind = State(initialValue: .arrive)
            _moment = State(initialValue: moment)
        }
    }

    var body: some View {
        ScrollView {
            VStack(spacing: Space.l) {
                WrapLayout {
                    ForEach(Kind.allCases, id: \.self) { other in
                        Button {
                            kind = other
                        } label: {
                            Text(other.title)
                        }
                        .buttonStyle(.chip(isSelected: kind == other))
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                if kind != .now {
                    DatePicker(
                        selection: $moment, in: days,
                        displayedComponents: [.date, .hourAndMinute]
                    ) {
                        Text(kind.title)
                    }
                    .datePickerStyle(.graphical)
                    .environment(\.timeZone, city.zone)
                    .tint(AuraColor.textInk.color(in: scheme))
                }
                Button {
                    pick(time)
                    dismiss()
                } label: {
                    Text(.planTimeDone)
                }
                .buttonStyle(.main)
            }
            .padding(Space.l)
            .padding(.top, Space.s)
        }
        .foregroundStyle(.textInk)
        .scrollBounceBehavior(.basedOnSize)
        .presentationDetents(kind == .now ? [.height(220), .large] : [.large])
        .presentationDragIndicator(.visible)
        .presentationBackground { AuraBackground() }
    }

    private var days: ClosedRange<Date> {
        // A moment that has just passed stays allowed while the sheet is open.
        let first = Date.now.addingTimeInterval(-5 * 60)
        return first...first.addingTimeInterval(Double(Self.farthest) * 24 * 60 * 60)
    }

    private var time: Trip.Time {
        switch kind {
        case .now: .now
        case .leave: .leave(moment)
        case .arrive: .arrive(moment)
        }
    }
}
