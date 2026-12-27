import Foundation

/// What the rider asks for: from where, to where and when.
public struct Trip: Hashable, Codable, Sendable {
    public enum End: Hashable, Codable, Sendable {
        /// Wherever the rider is. Only the app knows it, and never keeps it.
        case rider
        case place(TripPlace)

        public var place: TripPlace? {
            if case .place(let place) = self { place } else { nil }
        }
    }

    public enum Time: Hashable, Codable, Sendable {
        case now
        case leave(Date)
        case arrive(Date)

        public var isToArrive: Bool {
            if case .arrive = self { true } else { false }
        }
    }

    public var from: End
    public var to: End
    public var time: Time

    public init(from: End = .rider, to: End, time: Time = .now) {
        self.from = from
        self.to = to
        self.time = time
    }

    /// The way back.
    public var turned: Trip { Trip(from: to, to: from, time: time) }
}
