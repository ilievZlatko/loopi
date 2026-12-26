import LoopiCore
import LoopiDesign
import SwiftUI

extension LoopiError {
    var icon: Icon {
        self == .offline ? .wifiSlash : isNotInTimetable ? .infoFill : .warningFill
    }

    var title: LocalizedStringResource {
        self == .offline
            ? .errorOfflineTitle : isNotInTimetable ? .errorGoneTitle : .errorUnavailableTitle
    }

    var text: LocalizedStringResource {
        self == .offline
            ? .errorOfflineText : isNotInTimetable ? .errorGoneText : .errorUnavailableText
    }
}
