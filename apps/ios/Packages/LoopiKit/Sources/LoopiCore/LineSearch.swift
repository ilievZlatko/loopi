import Foundation

/// Finds lines and stops by what the rider types.
public struct LineSearch: Sendable {
    /// More stops than this are too many to choose from.
    private static let mostStops = 30

    /// How far apart the poles of one goal can stand, in metres.
    private static let oneGoal = 700.0

    private let words: String

    public init(_ words: String) {
        self.words = words.trimmingCharacters(in: .whitespaces)
    }

    public var isEmpty: Bool { words.isEmpty }

    /// By number first, then by where they go. Without words, all of them.
    public func lines(in all: [Line], mode: VehicleMode? = nil) -> [Line] {
        let wanted = all.filter { mode == nil || $0.mode == mode }
        guard !isEmpty else { return wanted }
        let byNumber = wanted.filter { begins($0.name) }
        let byPlace = wanted.filter { !begins($0.name) && (has($0.from) || has($0.to)) }
        return byNumber.filter { $0.name.count == words.count }
            + byNumber.filter { $0.name.count != words.count } + byPlace
    }

    /// Those whose name begins with the words first. Without words, none.
    public func stops(in all: [Stop]) -> [Stop] {
        Array(everyStop(in: all).prefix(Self.mostStops))
    }

    /// The same for somebody who wants to go there: the poles of a stop, on both
    /// sides of a street or around a square, are one place.
    public func goals(in all: [Stop], limit: Int) -> [Stop] {
        var goals: [Stop] = []
        for stop in everyStop(in: all) {
            guard goals.count < limit else { break }
            let isKnown = goals.contains {
                $0.name == stop.name && $0.location.metres(to: stop.location) < Self.oneGoal
            }
            if !isKnown { goals.append(stop) }
        }
        return goals
    }

    private func everyStop(in all: [Stop]) -> [Stop] {
        guard !isEmpty else { return [] }
        let found = all.filter { has($0.name) }
        let first = found.filter { begins($0.name) }
        let others = found.filter { !begins($0.name) }
        let byName = { (a: Stop, b: Stop) in
            a.name.localizedStandardCompare(b.name) == .orderedAscending
        }
        return first.sorted(by: byName) + others.sorted(by: byName)
    }

    private static let loose: String.CompareOptions = [.caseInsensitive, .diacriticInsensitive]

    private func begins(_ name: String) -> Bool {
        name.range(of: words, options: Self.loose.union(.anchored)) != nil
    }

    private func has(_ name: String) -> Bool {
        name.range(of: words, options: Self.loose) != nil
    }
}
