import LoopiCore
import LoopiDesign
import SwiftUI

struct LicenceView: View {
    let licence: Licence

    var body: some View {
        SettingsScreen(title: Text(verbatim: licence.name)) {
            Text(verbatim: LicenceText.reflowed(licence.text))
                .textStyle(.smallSemiBold)
                .textSelection(.enabled)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(Space.l)
                .glassCard()
        }
    }
}
