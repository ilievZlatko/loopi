import LoopiCore
import LoopiDesign
import SwiftUI

/// What the rider should know or decide on the way: the most important thing only.
struct TripNotes: View {
    let live: LiveTrip
    let moment: TripMoment
    let glass: AuraGlass

    @Environment(TripModel.self) private var trips
    @Environment(\.openURL) private var openURL

    var body: some View {
        if trips.offersNewRoute, let metres = moment.metresOff {
            offRoute(metres)
        } else if moment.asksAboutBoarding, let ride = moment.step.ride {
            boarding(ride)
        } else if let missed = moment.missedChange {
            NoteView(
                icon: .warningFill, text: Text(words(for: missed)),
                glass: glass, action: (.tripNewRoute, trips.findNewRoute))
        } else if live.isFromEndedTimetable {
            NoteView(icon: .clock, text: Text(.nowDataEnded), glass: glass)
        } else if !trips.isLocationAllowed {
            NoteView(
                icon: .warningFill, text: Text(.tripBlind), glass: glass,
                action: (.nowPlaceDeniedAction, openSettings))
        } else if isWeak {
            card(title: .tripWeakTitle, text: Text(.tripWeakText)) {}
        }
    }

    private func words(for missed: JourneyRide) -> LocalizedStringResource {
        missed.start <= moment.at
            ? .tripLeft(missed.line, missed.start.clockTime(in: live.city.timeZone))
            : .tripChangeRisk(missed.line, missed.from.name)
    }

    /// Only once it matters, and while the vehicle doesn't help out.
    private var isWeak: Bool {
        guard moment.source == .clock, moment.at.timeIntervalSince(live.startedAt) > 30 else {
            return false
        }
        if case .leave = moment.step { return false }
        return trips.riderPlace == nil
    }

    private func offRoute(_ metres: Double) -> some View {
        card(title: .tripOffTitle, text: Text(.tripOffText(metres.distanceName))) {
            Button(.tripNewRoute, action: trips.findNewRoute)
                .buttonStyle(.main)
            Button(.tripKeep, action: trips.keepGoing)
                .buttonStyle(.quiet(on: glass))
        }
    }

    private func boarding(_ ride: JourneyRide) -> some View {
        card(title: .tripAsk(ride.line), text: nil) {
            Button(.tripAskYes, action: trips.confirmBoarding)
                .buttonStyle(.main)
            Button(.tripMissed, action: trips.missIt)
                .buttonStyle(.quiet(on: glass))
        }
    }

    private func card(
        title: LocalizedStringResource, text: Text?, @ViewBuilder actions: () -> some View
    ) -> some View {
        VStack(alignment: .leading, spacing: Space.m) {
            HStack(alignment: .top, spacing: Space.m) {
                IconView(.warningFill, size: 22)
                VStack(alignment: .leading, spacing: Space.xs) {
                    Text(title).textStyle(.rowBold)
                    text?.textStyle(.smallSemiBold).foregroundStyle(.textSub)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .accessibilityElement(children: .combine)
            Group(subviews: actions()) { buttons in
                if !buttons.isEmpty {
                    VStack(spacing: Space.s) { buttons }
                }
            }
        }
        .padding(Space.l)
        .glassCard(glass == .sheet ? .sheet : .card)
    }

    private func openSettings() {
        if let settings = URL(string: UIApplication.openSettingsURLString) { openURL(settings) }
    }
}
