import LoopiCore
import LoopiDesign
import SwiftUI

/// How sure a journey's first ride is, and what else matters about it.
struct RouteStatus: View {
    let journey: Journey
    let now: Date
    let city: City
    /// Whether to say when it leaves, or how often the rider changes.
    let saysWhen: Bool

    var body: some View {
        if let ride = journey.rides.first {
            let status = ride.status
            StatusLabel(
                status.kind,
                Text(
                    verbatim: [status.words, detail(of: ride)].compactMap(\.self)
                        .joined(separator: ", ")))
        } else {
            HStack(spacing: Space.xs) {
                IconView(.personSimpleWalkFill, size: 16, growsLike: .footnote)
                Text(
                    verbatim:
                        "\(String(localized: .routeOnFoot)), \(journey.walkMetres.distanceName)"
                )
                .textStyle(.captionSemiBold)
            }
            .foregroundStyle(.textSub)
        }
    }

    private func detail(of ride: JourneyRide) -> String? {
        if saysWhen { return ride.leaving(at: now, in: city) }
        return journey.changes > 0 ? String(localized: .routeChanges(journey.changes)) : nil
    }
}
