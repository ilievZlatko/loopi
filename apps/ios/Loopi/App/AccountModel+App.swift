import LoopiAPI
import LoopiCore
import LoopiStore

extension AccountModel {
    /// - Parameter saved: What the account keeps the same on every phone.
    convenience init(keeping saved: SavedStore) {
        let vault = KeychainVault()
        // The Keychain outlives the app: who deletes Loopi and installs it
        // again doesn't expect to be logged in.
        if saved.riderID == nil { vault.write(nil) }
        self.init(
            rider: vault.read()?.rider,
            account: AccountClient(address: AppSettings.apiAddress, vault: vault),
            client: .ofTheApp, saved: saved)
    }
}
