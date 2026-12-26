import Foundation

extension Date {
    /// Whether news from this moment still counts as live (`project-scope.md`, 2.1).
    public func isFresh(at now: Date) -> Bool {
        now.timeIntervalSince(self) <= 90
    }

    /// How much later than planned it is, in whole minutes. Early counts as on time.
    func minutesLate(for scheduled: Date) -> Int {
        max(0, Int((timeIntervalSince(scheduled) / 60).rounded()))
    }
}
