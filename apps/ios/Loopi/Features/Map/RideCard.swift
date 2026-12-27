import LoopiCore
import LoopiDesign
import SwiftUI

/// The vehicle that the rider follows: how far it is on its way to their stop,
/// or to its next one.
struct RideCard: View {
    let ride: MapChoice.Ride
    let route: RouteModel
    let city: City
    let rider: Coordinate?
    let close: () -> Void

    @State private var catching: CatchRide?

    var body: some View {
        MapCard(close: close) {
            LineHeading(line: ride.line, destination: ride.destination)
        } content: {
            TimelineView(.periodic(from: .now, by: 5)) { timeline in
                content(at: timeline.date)
            }
        } footer: {
            VStack(spacing: Space.s) {
                if let caught {
                    Button(.tripCatch(ride.line)) { catching = caught }
                        .buttonStyle(.main)
                }
                WholeLineLink(id: ride.lineID, direction: route.direction?.id, city: city)
            }
        }
        .catching($catching)
    }

    /// The vehicle at the rider's stop, while it is still ahead of it.
    private var caught: CatchRide? {
        guard !route.isGone, let latest = route.ride,
            let call = latest.boarding(at: ride.pole, near: rider), call != latest.calls.last
        else { return nil }
        return CatchRide(latest.vehicle, at: call, in: city)
    }

    @ViewBuilder private func content(at now: Date) -> some View {
        if route.isGone {
            StatusLabel(.noLiveData, Text(.statusNone))
        } else if let latest = route.ride {
            if latest.vehicle.isLive(at: now) {
                way(of: latest, at: now)
            } else {
                StatusLabel(.noLiveData, Text(route.error == .offline ? .mapOffline : .statusNone))
            }
        } else if let error = route.error {
            StatusLabel(.noLiveData, Text(error == .offline ? .errorOfflineTitle : .mapStuck))
        } else {
            ProgressView().frame(maxWidth: .infinity, minHeight: 100)
        }
    }

    private func way(of latest: VehicleRide, at now: Date) -> some View {
        let boarding = latest.boarding(at: ride.pole, near: rider)
        let shown = boarding ?? latest.calls.first
        return VStack(alignment: .leading, spacing: Space.s) {
            LiveStatus(minutesLate: (shown?.minutesLate ?? latest.vehicle.minutesLate))
            if let shown {
                HStack(alignment: .lastTextBaseline, spacing: Space.m) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(title(isYours: boarding != nil))
                            .textStyle(.captionSemiBold)
                            .foregroundStyle(.textSub)
                        Text(shown.stop.name)
                            .textStyle(.bodyBold)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    MinutesText(minutesLeft: shown.minutesLeft(at: now))
                        .textStyle(.minutesRow)
                }
                .accessibilityElement(children: .combine)
            }
            if let direction = route.direction, let end = boarding ?? latest.calls.last,
                let progress = latest.progress(to: end.stop.id, on: direction)
            {
                RideBar(progress: progress, isLive: true)
            }
        }
    }

    private func title(isYours: Bool) -> LocalizedStringResource {
        if isYours { return .mapRideYours }
        return ride.pole.isEmpty ? .mapVehicleNext : .mapRidePassed
    }
}
