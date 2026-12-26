import Foundation
import LoopiCore

extension City {
    var zone: TimeZone { TimeZone(identifier: timeZone) ?? .current }
}
