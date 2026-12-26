import Foundation

/// Everything that leaves a stop on one day, by the timetable.
public struct StopDay: Hashable, Codable, Sendable {
    /// One line in one direction, with its times.
    public struct Table: Identifiable, Hashable, Sendable {
        public struct ID: Hashable, Sendable {
            public let lineID: Line.ID
            public let destination: String
        }

        /// The times within one hour.
        public struct Hour: Identifiable, Hashable, Sendable {
            /// When the hour begins.
            public let id: Date
            public let departures: [Departure]
        }

        public let id: ID
        public let line: String
        public let hours: [Hour]
    }

    /// Whether the times come from an earlier week, because the timetable has ended.
    public let isFromEndedTimetable: Bool
    /// Every line that stops here on any day, in number order.
    public let lines: [Line]
    /// In time order, with what has left.
    public let departures: [Departure]

    public init(isFromEndedTimetable: Bool, lines: [Line], departures: [Departure]) {
        self.isFromEndedTimetable = isFromEndedTimetable
        self.lines = lines
        self.departures = departures
    }

    /// The timetable of a pole that has several ids. `nil` for none.
    public init?(merging parts: [StopDay]) {
        guard !parts.isEmpty else { return nil }
        self.init(
            isFromEndedTimetable: parts.contains(where: \.isFromEndedTimetable),
            lines: Set(parts.flatMap(\.lines)).sorted {
                $0.name.localizedStandardCompare($1.name) == .orderedAscending
            },
            departures: parts.flatMap(\.departures).sorted { $0.scheduledTime < $1.scheduledTime })
    }

    /// The times of one line, or of every line in number order: a table for each
    /// place it goes to, the busiest first.
    public func tables(of lineID: Line.ID? = nil, in timeZone: TimeZone) -> [Table] {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = timeZone
        let byTable = Dictionary(grouping: departures) {
            Table.ID(lineID: $0.lineID, destination: $0.destination)
        }
        return lines.filter { lineID == nil || $0.id == lineID }.flatMap { line in
            byTable.filter { $0.key.lineID == line.id }
                .sorted {
                    ($1.value.count, $0.key.destination) < ($0.value.count, $1.key.destination)
                }
                .map { id, departures in
                    let byHour = Dictionary(grouping: departures) {
                        calendar.dateInterval(of: .hour, for: $0.scheduledTime)?.start
                            ?? $0.scheduledTime
                    }
                    return Table(
                        id: id, line: line.name,
                        hours: byHour.sorted { $0.key < $1.key }
                            .map { Table.Hour(id: $0.key, departures: $0.value) })
                }
        }
    }
}

extension StopDay.Table {
    /// The first time that hasn't passed.
    public func next(at now: Date) -> Departure? {
        hours.lazy.flatMap(\.departures).first { $0.scheduledTime >= now }
    }
}
