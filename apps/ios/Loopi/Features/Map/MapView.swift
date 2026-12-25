import LoopiCore
import LoopiDesign
import LoopiMap
import SwiftUI

/// The rider's city. Stops and live buses come next.
struct MapView: View {
    let city: City

    @State private var status = MapStatus.loading

    var body: some View {
        TransitMap(around: city.center, in: .ofTheApp, status: $status)
            .overlay {
                if status == .loading { ProgressView() }
            }
            .overlay { MapTopFade() }
            .overlay(alignment: .top) {
                if status == .incomplete { MapIncompleteLabel { status = .loading } }
            }
            .overlay(alignment: .bottomLeading) { MapCredit() }
    }
}
