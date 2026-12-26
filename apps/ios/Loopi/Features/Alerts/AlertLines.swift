import LoopiCore
import LoopiDesign
import SwiftUI

/// The numbers of an alert's lines, each kind of vehicle by its name.
struct AlertLines: View {
    let alert: ServiceAlert

    var body: some View {
        WrapLayout {
            ForEach(alert.linesByMode, id: \.mode) { group in
                Text(group.mode.name)
                    .textStyle(.smallBold)
                ForEach(group.lines) { LineNumber($0.name) }
            }
        }
    }
}
