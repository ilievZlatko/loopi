import LoopiDesign
import SwiftUI

struct SettingsCard<Rows: View>: View {
    @ViewBuilder let rows: Rows

    var body: some View {
        VStack(spacing: 0) { rows }
            .buttonStyle(.row)
            .padding(.horizontal, Space.l + Space.xs)
            .glassCard()
    }
}
