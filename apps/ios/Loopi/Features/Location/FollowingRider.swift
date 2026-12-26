import SwiftUI

extension View {
    /// Keeps `RiderLocation` up to date while this screen is open and the app is
    /// in front.
    func followingRider() -> some View {
        modifier(FollowingRider())
    }
}

private struct FollowingRider: ViewModifier {
    @Environment(RiderLocation.self) private var location
    @Environment(\.scenePhase) private var scenePhase

    func body(content: Content) -> some View {
        content.task(id: Work(isActive: scenePhase == .active, access: location.access)) {
            if scenePhase == .active { await location.follow() }
        }
    }

    private struct Work: Hashable {
        let isActive: Bool
        let access: RiderLocation.Access
    }
}
