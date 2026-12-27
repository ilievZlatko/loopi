#if DEBUG
    import LoopiCore
    import LoopiDesign
    import SwiftUI

    /// Plays the trip at 1×, 5× or 20×. Start the app with `-PlayTrip YES`.
    struct SpeedChips: View {
        static let isWanted = UserDefaults.standard.bool(forKey: "PlayTrip")

        @Environment(TripModel.self) private var trips

        var body: some View {
            if Self.isWanted {
                HStack(spacing: Space.s) {
                    ForEach(SimulatedTrip.speeds, id: \.self) { speed in
                        Button {
                            trips.play(speed: speed)
                        } label: {
                            Text(verbatim: "\(Int(speed))×")
                        }
                        .buttonStyle(.chip(isSelected: trips.simulated?.speed == speed))
                    }
                }
            }
        }
    }
#endif
