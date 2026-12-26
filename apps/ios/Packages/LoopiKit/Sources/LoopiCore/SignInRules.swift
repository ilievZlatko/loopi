import Foundation

/// What the API asks of an email and a password, so that a form can say so
/// before it is sent. The API has the last word.
public enum SignInRules {
    public static let passwordLength = 8...128
    public static let codeLength = 6

    public static func isEmail(_ text: String) -> Bool {
        let parts = text.split(separator: "@", omittingEmptySubsequences: false)
        guard text.count <= 254, parts.count == 2, !parts[0].isEmpty,
            !text.contains(where: \.isWhitespace)
        else { return false }
        let host = parts[1].split(separator: ".", omittingEmptySubsequences: false)
        return host.count > 1 && host.allSatisfy { !$0.isEmpty }
    }

    public static func isPassword(_ text: String) -> Bool {
        // The API counts Unicode's characters: an emoji can be several.
        passwordLength.contains(text.unicodeScalars.count)
            && !text.allSatisfy(\.isWhitespace)
    }

    /// The digits of what the rider typed or pasted, no more than a code has.
    public static func code(in text: String) -> String {
        String(text.filter { $0.isASCII && $0.isNumber }.prefix(codeLength))
    }
}
