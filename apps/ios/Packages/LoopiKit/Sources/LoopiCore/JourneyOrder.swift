/// What matters most to the rider in a list of journeys.
public enum JourneyOrder: String, CaseIterable, Sendable {
    /// The order the API gives them in.
    case best
    case fastest, lessWalking, fewerChanges
}

extension [Journey] {
    /// Two that are equal keep their places.
    /// - Parameter isToArrive: Whether the rider has to be there by a time. Then
    ///   the fastest is the one that lets them leave last.
    public func ordered(by order: JourneyOrder, isToArrive: Bool = false) -> [Journey] {
        func by<Value: Comparable>(_ value: (Journey) -> Value) -> [Journey] {
            enumerated()
                .sorted { (value($0.element), $0.offset) < (value($1.element), $1.offset) }
                .map(\.element)
        }
        return switch order {
        case .best: self
        case .fastest: isToArrive ? by { -$0.start.timeIntervalSince1970 } : by(\.end)
        case .lessWalking: by { ($0.walkMetres / 50).rounded() }
        case .fewerChanges: by(\.changes)
        }
    }
}
