import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI
import UserNotifications

/// What a trip tells with a sound.
struct NotificationsView: View {
    @State private var isDenied = false
    @Environment(\.openURL) private var openURL
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        SettingsScreen(title: Text(.notifyTitle)) {
            if isDenied {
                NoteView(
                    icon: .warningFill, text: Text(.notifyDenied),
                    action: (.nowPlaceDeniedAction, openSettings))
            }
            SettingsCard {
                NotificationSwitch(
                    title: .tripNextOff, text: .notifyOff, alerts: [.getOffNext])
                RowLine()
                NotificationSwitch(
                    title: .tripLeaveNow, text: .notifyLeave, alerts: [.leave, .busDue])
                RowLine()
                NotificationSwitch(title: .tripThere, text: .notifyThere, alerts: [.arrived])
            }
            Text(.notifyFoot)
                .textStyle(.smallSemiBold)
                .foregroundStyle(.textSub)
                .padding(.horizontal, Space.s)
        }
        .task(id: scenePhase) {
            let settings = await UNUserNotificationCenter.current().notificationSettings()
            isDenied = settings.authorizationStatus == .denied
        }
    }

    private func openSettings() {
        if let settings = URL(string: UIApplication.openNotificationSettingsURLString) {
            openURL(settings)
        }
    }
}
