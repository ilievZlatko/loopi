import Foundation

/// The samples every platform tests with, in `contracts/fixtures/api`.
func fixture(_ name: String) throws -> Data {
    var root = URL(filePath: #filePath)
    for _ in 1...7 { root.deleteLastPathComponent() }
    return try Data(contentsOf: root.appending(path: "contracts/fixtures/api/\(name).json"))
}
