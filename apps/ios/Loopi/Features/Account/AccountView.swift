import LoopiCore
import LoopiDesign
import SwiftUI

/// The rider's account: what we know about them, and the ways out.
struct AccountView: View {
    @State private var asksToLogOut = false
    @State private var asksToDelete = false
    @State private var isLeaving = false
    @State private var couldNotRemove = false
    @Environment(AccountModel.self) private var account
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        SettingsScreen(title: Text(.accountTitle)) {
            if let rider = account.rider {
                SettingsCard {
                    RiderRow(rider: rider, title: rider.title, text: rider.subtitle)
                }
                if couldNotRemove {
                    NoteView(icon: .warningFill, text: Text(.accountNotRemoved))
                } else if let error = account.syncError {
                    NoteView(
                        icon: error.icon,
                        text: Text(
                            error.code == "too_many_saved" ? .accountFull : .accountNotSynced))
                }
                SettingsCard {
                    NavigationLink(value: SettingsPage.name) {
                        SettingsRow(
                            .user, .accountName, value: rider.name.map(Text.init(verbatim:)))
                    }
                    if rider.email != nil {
                        SettingsLine()
                        NavigationLink(value: SettingsPage.password) {
                            SettingsRow(
                                .shieldCheck, .accountPassword, value: Text(.accountPasswordChange))
                        }
                    }
                }
                SettingsCard {
                    Button {
                        asksToLogOut = true
                    } label: {
                        SettingsRow(.signOut, .accountLogOut, sign: nil)
                    }
                    .confirmationDialog(
                        Text(.accountLogOutQuestion), isPresented: $asksToLogOut,
                        titleVisibility: .visible
                    ) {
                        Button(.accountLogOut) { account.logOut() }
                        Button(.accountLogOutRemove, role: .destructive) { isLeaving = true }
                    } message: {
                        Text(.accountLogOutText)
                    }
                    SettingsLine()
                    Button {
                        asksToDelete = true
                    } label: {
                        SettingsRow(.trash, .accountDelete, sign: nil)
                    }
                }
                .disabled(isLeaving)
            }
        }
        .sheet(isPresented: $asksToDelete) { DeleteAccountView().limitedTextSize() }
        // Logged out, here or on another phone: there is nothing to show.
        .onChange(of: account.rider == nil) { if account.rider == nil { dismiss() } }
        .task(id: isLeaving) {
            guard isLeaving else { return }
            couldNotRemove = false
            do {
                try await account.logOutAndRemoveItems()
            } catch {
                couldNotRemove = true
            }
            isLeaving = false
        }
    }
}
