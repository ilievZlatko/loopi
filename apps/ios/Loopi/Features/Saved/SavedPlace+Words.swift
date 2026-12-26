import LoopiCore
import LoopiDesign
import SwiftUI

extension SavedPlace.Kind {
    var icon: Icon {
        switch self {
        case .home: .houseFill
        case .work: .briefcaseFill
        case .school: .graduationCapFill
        case .gym: .starFill
        case .other: .mapPinFill
        }
    }

    var name: LocalizedStringResource {
        switch self {
        case .home: .placeHome
        case .work: .placeWork
        case .school: .placeSchool
        case .gym: .placeGym
        case .other: .placeOther
        }
    }
}

extension SavedPlace {
    /// The app's word for a home or a gym, so that it follows the language, and
    /// the rider's own for the others.
    var title: Text {
        kind.isOnlyOne ? Text(kind.name) : Text(verbatim: name)
    }
}
