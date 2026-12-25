import LoopiDesign
import SwiftUI

/// Between two rows with an icon: starts where their words do.
struct SettingsLine: View {
    @ScaledMetric(relativeTo: .body) private var icon: CGFloat = 24

    var body: some View {
        RowLine().padding(.leading, icon + Space.l)
    }
}
