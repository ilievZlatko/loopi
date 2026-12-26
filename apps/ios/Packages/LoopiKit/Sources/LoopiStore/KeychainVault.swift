import Foundation
import LoopiCore
import Security

/// Keeps the session in the phone's Keychain. It never leaves this phone, also
/// not in a backup: the rider logs in again on a new one.
public struct KeychainVault: SessionVault {
    private let service: String

    public init(service: String = "dev.loopi.session") {
        self.service = service
    }

    public func read() -> Session? {
        var query = item
        query[kSecReturnData] = true
        var found: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess,
            let data = found as? Data
        else { return nil }
        return try? JSONDecoder().decode(Session.self, from: data)
    }

    public func write(_ session: Session?) {
        SecItemDelete(item as CFDictionary)
        guard let session, let data = try? JSONEncoder().encode(session) else { return }
        var new = item
        new[kSecValueData] = data
        new[kSecAttrAccessible] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(new as CFDictionary, nil)
    }

    private var item: [CFString: Any] {
        [
            kSecClass: kSecClassGenericPassword, kSecAttrService: service,
            kSecAttrAccount: "session",
        ]
    }
}
