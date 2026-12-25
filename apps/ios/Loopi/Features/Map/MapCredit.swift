import LoopiDesign
import SwiftUI

/// Whose data the map is, as its licences ask. Leads to all sources and licences.
struct MapCredit: View {
    var body: some View {
        NavigationLink(value: SettingsPage.sources) {
            Text(verbatim: "OpenFreeMap © OpenMapTiles © OpenStreetMap")
                .textStyle(.captionSemiBold)
                // Larger, it would cover the map. The sources page has it in full size.
                .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                .foregroundStyle(.textSub)
                .multilineTextAlignment(.leading)
                .padding(.horizontal, Space.m)
                .padding(.vertical, Space.xs)
                .glass(.sheet, in: .rect(cornerRadius: Radius.line))
                .frame(minHeight: Size.tap, alignment: .bottom)
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityHint(Text(.settingsSources))
        .padding(Space.m)
    }
}
