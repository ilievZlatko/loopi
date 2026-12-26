import Foundation

/// The last answers of the API, kept on the phone so that lines, stops and
/// timetables open without a connection. Never keep one that shows where the
/// rider was, such as the stops around them.
public actor OfflineCopies {
    /// A copy, and when the API gave it.
    public struct Copy<Value: Codable & Sendable>: Codable, Sendable {
        public let value: Value
        public let at: Date
    }

    private let folder: URL

    /// How long the days stay, in seconds: two weeks.
    private static let longest: TimeInterval = 14 * 24 * 3600

    public init(folder: URL = .applicationSupportDirectory.appending(path: "copies")) {
        self.folder = folder
    }

    public func keep<Value>(_ value: Value, as key: CopyKey<Value>, at moment: Date = .now) {
        let file = file(for: key)
        guard let data = try? JSONEncoder().encode(Copy(value: value, at: moment)) else { return }
        makeFolder(file.deletingLastPathComponent())
        try? data.write(to: file, options: .atomic)
    }

    /// `nil` when there is none, or an older version of the app wrote it another way.
    public func kept<Value>(_ key: CopyKey<Value>) -> Copy<Value>? {
        guard let data = try? Data(contentsOf: file(for: key)) else { return nil }
        return try? JSONDecoder().decode(Copy<Value>.self, from: data)
    }

    /// Whether there is a copy that isn't older than so many seconds.
    public func has<Value>(
        _ key: CopyKey<Value>, notOlderThan age: TimeInterval, at now: Date = .now
    ) -> Bool {
        kept(key).map { now.timeIntervalSince($0.at) <= age } ?? false
    }

    /// Makes room: the days that are long over.
    public func removeOldDays(at now: Date = .now) {
        let days = folder.appending(path: CopyFolder.days.rawValue)
        let files = try? FileManager.default.contentsOfDirectory(
            at: days, includingPropertiesForKeys: [.contentModificationDateKey])
        for file in files ?? [] {
            let written = try? file.resourceValues(forKeys: [.contentModificationDateKey])
                .contentModificationDate
            if let written, now.timeIntervalSince(written) > Self.longest {
                try? FileManager.default.removeItem(at: file)
            }
        }
    }

    private func file<Value>(for key: CopyKey<Value>) -> URL {
        // Ids come from the cities' data, and could hold a slash.
        let name = key.name.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? key.name
        return folder.appending(path: key.folder.rawValue).appending(path: name + ".json")
    }

    /// Outside the phone's backup: the API has it all.
    private func makeFolder(_ path: URL) {
        guard !FileManager.default.fileExists(atPath: path.path()) else { return }
        try? FileManager.default.createDirectory(at: path, withIntermediateDirectories: true)
        var folder = folder
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? folder.setResourceValues(values)
    }
}
