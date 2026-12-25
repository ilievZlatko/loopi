import SwiftUI

struct RideBarContent: View {
    let layout: RideBarLayout
    let stops: [Double]
    let isLive: Bool

    var body: some View {
        let middle = RideBarLayout.height / 2
        ZStack(alignment: .leading) {
            RideBarTravelled(isLive: isLive)
                .frame(width: layout.travelled)
            ForEach(stops, id: \.self) { stop in
                if let center = layout.center(ofStop: stop) {
                    Circle()
                        .fill(.textInk)
                        .frame(width: RideBarLayout.stop, height: RideBarLayout.stop)
                        .position(x: center, y: middle)
                }
            }
            BusFace(
                body: isLive ? .rideOn : .textInk,
                face: isLive ? .rideFill : .mapLand
            )
            .frame(width: RideBarLayout.bus, height: RideBarLayout.bus)
            .position(x: layout.busCenter, y: middle)
        }
    }
}
