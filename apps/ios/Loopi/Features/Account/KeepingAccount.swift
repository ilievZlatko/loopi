import LoopiStore
import SwiftUI

extension View {
    /// Tells the rider's account what they save here, and hears what they saved
    /// on another phone whenever they come back.
    func keepingAccount() -> some View {
        modifier(KeepingAccount())
    }
}

private struct KeepingAccount: ViewModifier {
    @Environment(SavedStore.self) private var saved
    @Environment(AccountModel.self) private var account
    @Environment(\.scenePhase) private var scenePhase

    func body(content: Content) -> some View {
        content
            .onChange(of: saved.items) { account.syncSoon() }
            .onChange(of: scenePhase, initial: true) {
                if scenePhase == .active { account.syncSoon() }
            }
    }
}
