import Foundation
import LoopiCore

extension Double {
    /// So many metres in words, such as "150 m" or "1.8 km". Metric on every phone:
    /// so are the signs in our cities.
    var distanceName: String {
        guard self >= 1000 else {
            return String(localized: .distanceMetres(Int((self / 10).rounded()) * 10))
        }
        let digits = self < 10_000 ? 0...1 : 0...0
        let kilometres = (self / 1000).formatted(.number.precision(.fractionLength(digits)))
        return String(localized: .distanceKilometres(kilometres))
    }
}
