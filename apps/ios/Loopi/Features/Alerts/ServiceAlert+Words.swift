import Foundation
import LoopiCore
import LoopiDesign

extension ServiceAlert.Effect {
    var title: LocalizedStringResource {
        switch self {
        case .noService: .alertsNoService
        case .reducedService: .alertsReduced
        case .delays: .alertsDelays
        case .detour: .alertsDetour
        case .stopMoved: .alertsStopMoved
        case .extraService: .alertsExtra
        case .modifiedService, .other: .alertsOther
        }
    }

    var icon: Icon {
        switch self {
        case .noService, .stopMoved: .warningFill
        case .reducedService, .delays: .clock
        case .detour: .path
        case .extraService: .plus
        case .modifiedService, .other: .infoFill
        }
    }
}

extension ServiceAlert {
    /// The day it starts, such as "8 December".
    func startName(in city: City) -> String? {
        start.map { ServiceDay(of: $0, in: city.zone).dateName(seenOn: .now) }
    }

    /// Its text, marked with its language so that VoiceOver reads it well.
    var spokenText: AttributedString { spoken(text) }

    /// The same line by line: the city's texts have no space between them.
    var paragraphs: [AttributedString] {
        text.split(whereSeparator: \.isNewline).map(spoken)
    }

    /// How its text begins, up to the last whole word that fits.
    func spokenText(upTo length: Int) -> AttributedString {
        guard text.count > length else { return spokenText }
        let start = text.prefix(length)
        let end = start.lastIndex(where: \.isWhitespace) ?? start.endIndex
        return spoken(start[..<end] + "…")
    }

    private func spoken(_ words: some StringProtocol) -> AttributedString {
        var words = AttributedString(String(words))
        words.languageIdentifier = language
        return words
    }

    /// The name of its language, when it isn't the app's.
    var foreignLanguage: String? {
        guard language != Language.ofTheApp.rawValue else { return nil }
        return Locale.current.localizedString(forLanguageCode: language)
    }
}
