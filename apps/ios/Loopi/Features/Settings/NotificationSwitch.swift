import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// Switches some of a trip's alerts on and off.
struct NotificationSwitch: View {
    let title: LocalizedStringResource
    let text: LocalizedStringResource
    let alerts: [TripAlert.Kind]

    @Environment(Preferences.self) private var preferences
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        Toggle(isOn: isOn) {
            VStack(alignment: .leading, spacing: 0) {
                Text(title).textStyle(.bodySemiBold)
                Text(text)
                    .textStyle(.captionSemiBold)
                    .foregroundStyle(.textSub)
            }
        }
        .tint(AuraColor.textInk.color(in: scheme).opacity(scheme == .dark ? 0.6 : 1))
        .padding(.vertical, Space.m)
    }

    private var isOn: Binding<Bool> {
        Binding {
            alerts.allSatisfy(preferences.wants)
        } set: {
            preferences.set(alerts, isOn: $0)
        }
    }
}
